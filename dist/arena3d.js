import * as THREE from 'three';
import { characterRegistry, createProceduralFallbackSpriteDataUrl } from './characterRegistry.js';
import { MAPS, SOUL_DEFS } from './data.js';
export class Arena3D {
    constructor(canvas) {
        this.worldGroup = new THREE.Group();
        this.dynamicObstacleGroup = new THREE.Group();
        this.fighterGroup = new THREE.Group();
        this.projGroup = new THREE.Group();
        this.fxGroup = new THREE.Group();
        this.texLoader = new THREE.TextureLoader();
        this.charTextures = new Map();
        this.poseTextures = new Map();
        this.groundTextures = new Map();
        this.fighterVisuals = new Map();
        this.projMeshes = [];
        this.ringPool = [];
        this.floatingTexts = [];
        this.dynamicObstacleMeshes = new Map();
        this.judgementBeams = [];
        this.snowParticles = null;
        this.camTarget = new THREE.Vector3(0, 0, 0);
        this.shakeTime = 0;
        this.shakeMag = 0;
        this.quality = 'high';
        this.currentMapId = 'frostwood';
        this.raycaster = new THREE.Raycaster();
        this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        this.canvas = canvas;
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.08;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFShadowMap;
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / Math.max(1, window.innerHeight), 0.5, 160);
        this.camera.position.set(0, 20, 16);
        this.hemiLight = new THREE.HemisphereLight(0xcce4ff, 0x30384c, 1.5);
        this.scene.add(this.hemiLight);
        this.dirLight = new THREE.DirectionalLight(0xffffff, 2.4);
        this.dirLight.position.set(16, 28, 14);
        this.dirLight.castShadow = true;
        this.dirLight.shadow.mapSize.set(1024, 1024);
        this.dirLight.shadow.camera.near = 2;
        this.dirLight.shadow.camera.far = 90;
        const d = 28;
        this.dirLight.shadow.camera.left = -d;
        this.dirLight.shadow.camera.right = d;
        this.dirLight.shadow.camera.top = d;
        this.dirLight.shadow.camera.bottom = -d;
        this.dirLight.shadow.bias = -0.0005;
        this.scene.add(this.dirLight);
        this.scene.add(this.dirLight.target);
        this.scene.add(this.worldGroup);
        this.scene.add(this.dynamicObstacleGroup);
        this.scene.add(this.fighterGroup);
        this.scene.add(this.projGroup);
        this.scene.add(this.fxGroup);
        // Preload registered character textures (with procedural fallback if a custom character lacks a PNG)
        for (const cfg of characterRegistry.list()) {
            this.getCharacterTexture(cfg.id);
        }
        // Preload ground textures
        for (const mid of Object.keys(MAPS)) {
            const tex = this.texLoader.load(MAPS[mid].groundTexture);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(8, 8);
            this.groundTextures.set(mid, tex);
        }
        // Shared projectile geometries (object-pooled for 60FPS)
        this.projPoolGeo = {
            bone: new THREE.BoxGeometry(0.32, 0.28, 1.15),
            spear: new THREE.ConeGeometry(0.24, 1.45, 6),
            fire: new THREE.SphereGeometry(0.34, 8, 8),
            seed: new THREE.SphereGeometry(0.22, 6, 6),
            laser: new THREE.BoxGeometry(1.1, 0.7, 14),
            vine: new THREE.CylinderGeometry(0.26, 0.34, 1.8, 6),
            petal: new THREE.OctahedronGeometry(0.3, 0),
            yellowShot: new THREE.BoxGeometry(0.22, 0.22, 0.8),
            judgement: new THREE.CylinderGeometry(0.9, 0.9, 12, 8),
        };
        this.projPoolGeo.spear.rotateX(Math.PI / 2);
        // Pre-allocate 140 projectile meshes
        for (let i = 0; i < 140; i++) {
            const mat = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                emissive: 0xffffff,
                emissiveIntensity: 0.65,
                roughness: 0.3,
            });
            const mesh = new THREE.Mesh(this.projPoolGeo.bone, mat);
            mesh.visible = false;
            this.projGroup.add(mesh);
            this.projMeshes.push(mesh);
        }
        // Pre-allocate 28 effect rings
        const ringGeo = new THREE.RingGeometry(0.75, 1.0, 28);
        ringGeo.rotateX(-Math.PI / 2);
        for (let i = 0; i < 28; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0.8,
                side: THREE.DoubleSide,
            });
            const mesh = new THREE.Mesh(ringGeo, mat);
            mesh.visible = false;
            mesh.position.y = 0.08;
            this.fxGroup.add(mesh);
            this.ringPool.push({ mesh, mat });
        }
        // Aim guide line & reticle
        const lineGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0.12, 0),
            new THREE.Vector3(0, 0.12, 5),
        ]);
        this.aimLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xffe600, transparent: true, opacity: 0.65 }));
        this.fxGroup.add(this.aimLine);
        const dotGeo = new THREE.RingGeometry(0.35, 0.55, 16);
        dotGeo.rotateX(-Math.PI / 2);
        this.aimDot = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: 0xffe600, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
        this.aimDot.position.y = 0.12;
        this.fxGroup.add(this.aimDot);
        this.resize();
        this.canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
        });
    }
    setQuality(q) {
        this.quality = q;
        this.renderer.setPixelRatio(q === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : 1);
        this.renderer.shadowMap.enabled = q === 'high';
        this.dirLight.castShadow = q === 'high';
    }
    resize() {
        const w = window.innerWidth;
        const h = Math.max(1, window.innerHeight);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h, false);
    }
    screenToGround(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ny = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
        this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
        const out = new THREE.Vector3();
        return this.raycaster.ray.intersectPlane(this.groundPlane, out);
    }
    addShake(mag, duration) {
        this.shakeMag = Math.max(this.shakeMag, mag);
        this.shakeTime = Math.max(this.shakeTime, duration);
    }
    buildMap(mapId) {
        this.currentMapId = mapId;
        const map = MAPS[mapId];
        // Clear previous map meshes
        while (this.worldGroup.children.length > 0) {
            this.worldGroup.remove(this.worldGroup.children[0]);
        }
        this.clearDynamicObstacles();
        this.judgementBeams = [];
        this.snowParticles = null;
        this.scene.background = new THREE.Color(map.skyColor);
        this.scene.fog = new THREE.Fog(map.fogColor, 42, 92);
        this.hemiLight.color.setHex(map.ambientHex);
        this.dirLight.color.setHex(map.sunHex);
        const size = map.halfSize * 2;
        const groundTex = this.groundTextures.get(mapId);
        const groundMat = new THREE.MeshStandardMaterial({
            map: groundTex,
            roughness: mapId === 'goldenhall' ? 0.35 : 0.78,
            metalness: mapId === 'goldenhall' ? 0.2 : 0.05,
        });
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.worldGroup.add(ground);
        // Arena perimeter boundary walls
        const wallColor = mapId === 'goldenhall' ? 0x9b7228 : 0x5c7ca4;
        const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.6, metalness: mapId === 'goldenhall' ? 0.35 : 0.05 });
        const h = 3.2;
        const thick = 2.0;
        const borders = [
            [0, -map.halfSize - thick / 2, size + thick * 2, thick],
            [0, map.halfSize + thick / 2, size + thick * 2, thick],
            [-map.halfSize - thick / 2, 0, thick, size],
            [map.halfSize + thick / 2, 0, thick, size],
        ];
        for (const [bx, bz, bw, bd] of borders) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(bw, h, bd), wallMat);
            m.position.set(bx, h / 2, bz);
            m.receiveShadow = true;
            m.castShadow = true;
            this.worldGroup.add(m);
        }
        // Zones (ice, bushes, switches, healpad)
        for (const z of map.zones) {
            if (z.kind === 'ice') {
                const iceMat = new THREE.MeshStandardMaterial({
                    color: 0x8be4ff,
                    emissive: 0x1a5b88,
                    emissiveIntensity: 0.35,
                    roughness: 0.12,
                    metalness: 0.2,
                    transparent: true,
                    opacity: 0.72,
                });
                const m = new THREE.Mesh(new THREE.BoxGeometry(z.w, 0.06, z.d), iceMat);
                m.position.set(z.x, 0.03, z.z);
                m.receiveShadow = true;
                this.worldGroup.add(m);
            }
            else if (z.kind === 'bush') {
                const bushColor = mapId === 'goldenhall' ? 0x6b5620 : 0x2b6e5e;
                const bushMat = new THREE.MeshStandardMaterial({
                    color: bushColor,
                    roughness: 0.85,
                    transparent: true,
                    opacity: 0.78,
                });
                const bush = new THREE.Mesh(new THREE.BoxGeometry(z.w, 1.15, z.d), bushMat);
                bush.position.set(z.x, 0.58, z.z);
                bush.castShadow = true;
                bush.receiveShadow = true;
                this.worldGroup.add(bush);
                // Decorative snow/gold tufts on top
                const capMat = new THREE.MeshStandardMaterial({
                    color: mapId === 'goldenhall' ? 0xe4b84a : 0xdff2ff,
                    roughness: 0.6,
                });
                const cap = new THREE.Mesh(new THREE.BoxGeometry(z.w * 0.88, 0.18, z.d * 0.88), capMat);
                cap.position.set(z.x, 1.22, z.z);
                this.worldGroup.add(cap);
            }
            else if (z.kind === 'switch') {
                const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.25, 8), new THREE.MeshStandardMaterial({ color: 0x38e8ff, emissive: 0x1488aa, emissiveIntensity: 0.8 }));
                pad.position.set(z.x, 0.13, z.z);
                this.worldGroup.add(pad);
            }
            else if (z.kind === 'healpad') {
                const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xaa8800, emissiveIntensity: 0.65 }));
                pad.position.set(z.x, 0.07, z.z);
                this.worldGroup.add(pad);
            }
        }
        // Static obstacles
        for (const o of map.obstacles) {
            this.worldGroup.add(this.createObstacleMesh(o, mapId));
        }
        // Frostwood falling snow particles
        if (mapId === 'frostwood') {
            const count = 220;
            const positions = new Float32Array(count * 3);
            for (let i = 0; i < count; i++) {
                positions[i * 3] = (Math.random() - 0.5) * size;
                positions[i * 3 + 1] = 1 + Math.random() * 14;
                positions[i * 3 + 2] = (Math.random() - 0.5) * size;
            }
            const pGeo = new THREE.BufferGeometry();
            pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            const pMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.28, transparent: true, opacity: 0.78 });
            this.snowParticles = new THREE.Points(pGeo, pMat);
            this.worldGroup.add(this.snowParticles);
        }
        // Golden Hall decorative sunbeams & Judgement laser beams (hidden until Judgement triggers)
        if (mapId === 'goldenhall') {
            for (let i = -2; i <= 2; i++) {
                const beamGeo = new THREE.CylinderGeometry(0.75, 0.75, 16, 8);
                const beamMat = new THREE.MeshBasicMaterial({
                    color: 0xffe600,
                    transparent: true,
                    opacity: 0.0,
                });
                const beam = new THREE.Mesh(beamGeo, beamMat);
                beam.position.set(i * 9, 8, 0);
                this.worldGroup.add(beam);
                this.judgementBeams.push(beam);
            }
        }
    }
    createObstacleMesh(o, mapId) {
        const group = new THREE.Group();
        group.position.set(o.x, 0, o.z);
        if (o.kind === 'tree') {
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.48, 1.5, 6), new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.9 }));
            trunk.position.y = 0.75;
            trunk.castShadow = true;
            group.add(trunk);
            const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e5648, roughness: 0.8 });
            const snowMat = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, roughness: 0.65 });
            for (let i = 0; i < 3; i++) {
                const cone = new THREE.Mesh(new THREE.ConeGeometry(1.45 - i * 0.3, 1.7, 7), leafMat);
                cone.position.y = 1.9 + i * 1.05;
                cone.castShadow = true;
                group.add(cone);
                const cap = new THREE.Mesh(new THREE.ConeGeometry(1.05 - i * 0.24, 0.75, 7), snowMat);
                cap.position.y = 2.4 + i * 1.05;
                group.add(cap);
            }
        }
        else if (o.kind === 'snowman') {
            const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.6 });
            const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), snowMat);
            b1.position.y = 0.85;
            b1.castShadow = true;
            const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 10), snowMat);
            b2.position.y = 2.05;
            b2.castShadow = true;
            const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0xff3848 }));
            scarf.position.y = 1.58;
            const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 6), new THREE.MeshStandardMaterial({ color: 0xff8822 }));
            nose.rotation.x = Math.PI / 2;
            nose.position.set(0, 2.05, 0.68);
            group.add(b1, b2, scarf, nose);
        }
        else if (o.kind === 'snowpoff') {
            const poff = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), new THREE.MeshStandardMaterial({ color: 0xeef7ff, roughness: 0.7 }));
            poff.scale.set(1.1, 0.75, 1.1);
            poff.position.y = 0.6;
            poff.castShadow = true;
            group.add(poff);
        }
        else if (o.kind === 'pillar') {
            const goldMat = new THREE.MeshStandardMaterial({ color: 0xdca832, metalness: 0.45, roughness: 0.3 });
            const base = new THREE.Mesh(new THREE.BoxGeometry(o.w, 0.6, o.d), goldMat);
            base.position.y = 0.3;
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(o.w * 0.42, o.w * 0.46, o.h - 1.2, 10), goldMat);
            shaft.position.y = o.h / 2;
            shaft.castShadow = true;
            shaft.receiveShadow = true;
            const top = new THREE.Mesh(new THREE.BoxGeometry(o.w * 1.05, 0.6, o.d * 1.05), goldMat);
            top.position.y = o.h - 0.3;
            group.add(base, shaft, top);
        }
        else {
            const mat = new THREE.MeshStandardMaterial({
                color: mapId === 'goldenhall' ? 0xc2922c : 0x7698bd,
                roughness: 0.55,
                metalness: mapId === 'goldenhall' ? 0.3 : 0.08,
            });
            const box = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.d), mat);
            box.position.y = o.h / 2;
            box.castShadow = true;
            box.receiveShadow = true;
            group.add(box);
        }
        return group;
    }
    clearDynamicObstacles() {
        while (this.dynamicObstacleGroup.children.length > 0) {
            this.dynamicObstacleGroup.remove(this.dynamicObstacleGroup.children[0]);
        }
        this.dynamicObstacleMeshes.clear();
    }
    syncDynamicObstacles(obstacles) {
        // Remove expired
        for (const [obs, mesh] of this.dynamicObstacleMeshes.entries()) {
            if (!obstacles.includes(obs)) {
                this.dynamicObstacleGroup.remove(mesh);
                this.dynamicObstacleMeshes.delete(obs);
            }
        }
        // Add new bone walls
        for (const obs of obstacles) {
            if (!this.dynamicObstacleMeshes.has(obs)) {
                const mat = new THREE.MeshStandardMaterial({
                    color: 0xf4f6ff,
                    emissive: 0x334466,
                    emissiveIntensity: 0.3,
                    roughness: 0.4,
                });
                const mesh = new THREE.Mesh(new THREE.BoxGeometry(obs.w, obs.h, obs.d), mat);
                mesh.position.set(obs.x, obs.h / 2, obs.z);
                mesh.castShadow = true;
                this.dynamicObstacleGroup.add(mesh);
                this.dynamicObstacleMeshes.set(obs, mesh);
            }
        }
    }
    clearFighters() {
        for (const v of this.fighterVisuals.values()) {
            v.barTex.dispose();
            this.fighterGroup.remove(v.group);
        }
        this.fighterVisuals.clear();
    }
    getCharacterTexture(charId) {
        const existing = this.charTextures.get(charId);
        if (existing)
            return existing;
        const cfg = characterRegistry.get(charId);
        const fallbackUrl = createProceduralFallbackSpriteDataUrl(cfg.sprite.fallbackColor || cfg.accentColor);
        const tex = this.texLoader.load(cfg.sprite.path || fallbackUrl, undefined, undefined, () => {
            // Automatic procedural pixel-art fallback if custom sprite PNG is missing
            const img = new Image();
            img.onload = () => {
                tex.image = img;
                tex.needsUpdate = true;
            };
            img.src = fallbackUrl;
        });
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        this.charTextures.set(charId, tex);
        return tex;
    }
    getPoseTexture(id, path) {
        if (!path)
            return this.getCharacterTexture(id);
        let texture = this.poseTextures.get(path);
        if (!texture) {
            texture = this.texLoader.load(path);
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.magFilter = THREE.NearestFilter;
            texture.minFilter = THREE.NearestFilter;
            this.poseTextures.set(path, texture);
        }
        return texture;
    }
    getOrCreateFighterVisual(f) {
        const existing = this.fighterVisuals.get(f.id);
        if (existing)
            return existing;
        const group = new THREE.Group();
        // Ground shadow
        const shadowGeo = new THREE.CircleGeometry(0.85, 16);
        shadowGeo.rotateX(-Math.PI / 2);
        const shadow = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42 }));
        shadow.position.y = 0.04;
        group.add(shadow);
        // Soul aura ring
        const ringGeo = new THREE.RingGeometry(0.88, 1.12, 24);
        ringGeo.rotateX(-Math.PI / 2);
        const soulRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
        soulRing.position.y = 0.07;
        group.add(soulRing);
        // Green soul directional shield
        const shieldGeo = new THREE.BoxGeometry(1.5, 1.5, 0.22);
        const shieldMesh = new THREE.Mesh(shieldGeo, new THREE.MeshBasicMaterial({ color: 0x2cff60, transparent: true, opacity: 0.65 }));
        shieldMesh.visible = false;
        group.add(shieldMesh);
        // Bullet-hell protection cage
        const cage = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.7, 2.3), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.8 }));
        cage.position.y = 1.4;
        cage.visible = false;
        group.add(cage);
        // Crisp pixel-art sprite billboard
        const spriteMat = new THREE.SpriteMaterial({
            map: this.getCharacterTexture(f.charId),
            transparent: true,
            alphaTest: 0.1,
        });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.scale.set(2.55, 2.55, 1);
        sprite.position.y = 1.3;
        group.add(sprite);
        // Overhead HP + Resolve + Name bar sprite
        const barCanvas = document.createElement('canvas');
        barCanvas.width = 160;
        barCanvas.height = 46;
        const barCtx = barCanvas.getContext('2d');
        const barTex = new THREE.CanvasTexture(barCanvas);
        barTex.colorSpace = THREE.SRGBColorSpace;
        const barSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: barTex, transparent: true, depthTest: false }));
        barSprite.scale.set(2.8, 0.82, 1);
        barSprite.position.y = 3.05;
        barSprite.renderOrder = 20;
        group.add(barSprite);
        this.fighterGroup.add(group);
        const vis = {
            group,
            sprite,
            shadow,
            soulRing,
            cage,
            shieldMesh,
            barSprite,
            barCanvas,
            barCtx,
            barTex,
            lastBarKey: '',
        };
        this.fighterVisuals.set(f.id, vis);
        return vis;
    }
    drawFighterBar(v, f) {
        const key = `${Math.round(f.hp)}_${Math.round(f.resolve)}_${f.mercyAvailable ? 1 : 0}_${f.soulColor}_${f.inBulletHell ? 1 : 0}`;
        if (key === v.lastBarKey)
            return;
        v.lastBarKey = key;
        const ctx = v.barCtx;
        ctx.clearRect(0, 0, 160, 46);
        // Name or MERCY prompt
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        if (f.mercyAvailable) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(16, 0, 128, 17);
            ctx.fillStyle = '#ffe600';
            ctx.fillText('★ MERCY可能 [F] ★', 80, 13);
        }
        else if (f.inBulletHell) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(24, 0, 112, 17);
            ctx.fillStyle = '#38e8ff';
            ctx.fillText('弾幕回避中', 80, 13);
        }
        else {
            ctx.fillStyle = '#000000';
            ctx.fillText(f.name, 81, 14);
            ctx.fillStyle = f.isPlayer ? '#ffe600' : '#ffffff';
            ctx.fillText(f.name, 80, 13);
        }
        // HP bar
        const hpRatio = Math.max(0, Math.min(1, f.hp / f.maxHp));
        ctx.fillStyle = '#000000';
        ctx.fillRect(18, 19, 124, 12);
        ctx.fillStyle = f.isPlayer ? '#2cff60' : '#ff3848';
        ctx.fillRect(20, 21, Math.round(120 * hpRatio), 8);
        // Resolve bar
        const resRatio = Math.max(0, Math.min(1, f.resolve / f.maxResolve));
        ctx.fillStyle = '#000000';
        ctx.fillRect(18, 33, 124, 9);
        ctx.fillStyle = f.mercyAvailable ? '#2cff60' : '#ffe600';
        ctx.fillRect(20, 35, Math.round(120 * resRatio), 5);
        v.barTex.needsUpdate = true;
    }
    spawnFloatingText(x, y, z, text, color = '#ffffff') {
        const canvas = document.createElement('canvas');
        canvas.width = 180;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');
        ctx.font = 'bold 26px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 6;
        ctx.strokeText(text, 90, 34);
        ctx.fillStyle = color;
        ctx.fillText(text, 90, 34);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
        const sprite = new THREE.Sprite(mat);
        sprite.position.set(x, y, z);
        sprite.scale.set(2.6, 0.72, 1);
        sprite.renderOrder = 30;
        this.fxGroup.add(sprite);
        this.floatingTexts.push({ sprite, vy: 2.6, ttl: 0.75, maxTtl: 0.75 });
    }
    render(dt, fighters, player, projectiles, rings, dynamicObstacles, judgementActive, isTitle) {
        this.syncDynamicObstacles(dynamicObstacles);
        // Update snow particles
        if (this.snowParticles) {
            const pos = this.snowParticles.geometry.attributes.position;
            for (let i = 0; i < pos.count; i++) {
                let y = pos.getY(i) - dt * 2.4;
                if (y < 0.2)
                    y = 14;
                pos.setY(i, y);
            }
            pos.needsUpdate = true;
        }
        // Golden Hall Judgement beams pulse
        if (this.judgementBeams.length > 0) {
            const t = performance.now() * 0.004;
            for (let i = 0; i < this.judgementBeams.length; i++) {
                const b = this.judgementBeams[i];
                const mat = b.material;
                mat.opacity = judgementActive ? 0.28 + Math.sin(t + i) * 0.15 : 0;
                b.position.z = Math.sin(t * 0.55 + i * 1.4) * 18;
            }
        }
        // Update fighters
        for (const f of fighters) {
            const v = this.getOrCreateFighterVisual(f);
            if (!f.alive) {
                v.group.visible = false;
                continue;
            }
            // Hide bush-concealed distant enemies from player
            let hiddenInBush = false;
            if (!f.isPlayer && f.inBush && player && player.alive) {
                const dist = Math.hypot(f.x - player.x, f.z - player.z);
                if (dist > 7.5)
                    hiddenInBush = true;
            }
            v.group.visible = !hiddenInBush;
            v.group.position.set(f.x, 0, f.z);
            // Walk bob + jump height + Bloom burrow
            const speed = Math.hypot(f.vx, f.vz);
            const bob = speed > 0.5 ? Math.abs(Math.sin(f.animPhase * 10)) * 0.22 : Math.sin(f.animPhase * 2.5) * 0.05;
            const burrowOffset = f.burrowTimer > 0 ? -0.95 : 0;
            v.sprite.position.y = 1.3 + f.y + bob + burrowOffset;
            // Horizontal facing flip
            const flip = f.facingLeft ? -1 : 1;
            v.sprite.scale.set(2.55 * flip, f.burrowTimer > 0 ? 1.1 : 2.55, 1);
            // Opacity & hit flash
            const mat = v.sprite.material;
            const cfg = characterRegistry.get(f.charId);
            const pose = f.basicCd > Math.max(0, cfg.basicCooldown - 0.14) ? cfg.sprite.attackFrame : speed > 0.5 ? cfg.sprite.walkFrames?.[Math.floor(f.animPhase * 9) % 2] : undefined;
            const texture = this.getPoseTexture(f.charId, pose);
            if (mat.map !== texture && texture.image) {
                mat.map = texture;
                mat.needsUpdate = true;
            }
            mat.opacity = f.inBush ? 0.55 : f.invulnTimer > 0 ? 0.65 : 1.0;
            if (f.hitFlashTimer > 0) {
                mat.color.setHex(0xff7777);
            }
            else if (f.mercyAvailable) {
                mat.color.setHex(0xfff088);
            }
            else {
                mat.color.setHex(0xffffff);
            }
            // Soul ring color
            const ringMat = v.soulRing.material;
            ringMat.color.set(SOUL_DEFS[f.soulColor].hex);
            v.soulRing.scale.setScalar(f.mercyAvailable ? 1.25 : 1.0);
            // Green shield visual
            v.shieldMesh.visible = f.soulColor === 'green';
            if (f.soulColor === 'green') {
                const ang = Math.atan2(f.aimZ, f.aimX);
                v.shieldMesh.position.set(Math.cos(ang) * 1.25, 1.2, Math.sin(ang) * 1.25);
                v.shieldMesh.rotation.y = -ang + Math.PI / 2;
            }
            // Bullet-hell cage
            v.cage.visible = f.inBulletHell;
            if (f.inBulletHell) {
                v.cage.rotation.y += dt * 1.4;
            }
            this.drawFighterBar(v, f);
        }
        // Update pooled projectiles
        for (let i = 0; i < this.projMeshes.length; i++) {
            const mesh = this.projMeshes[i];
            const p = projectiles[i];
            if (!p || !p.active) {
                mesh.visible = false;
                continue;
            }
            mesh.visible = true;
            mesh.geometry = this.projPoolGeo[p.kind] || this.projPoolGeo.bone;
            mesh.position.set(p.x, p.y, p.z);
            mesh.rotation.set(0, -p.angle + Math.PI / 2, 0);
            const mat = mesh.material;
            mat.color.setHex(p.color);
            mat.emissive.setHex(p.color);
        }
        // Update pooled effect rings
        for (let i = 0; i < this.ringPool.length; i++) {
            const rv = this.ringPool[i];
            const r = rings[i];
            if (!r) {
                rv.mesh.visible = false;
                continue;
            }
            rv.mesh.visible = true;
            rv.mesh.position.set(r.x, 0.1, r.z);
            const progress = 1 - r.ttl / r.maxTtl;
            const rad = Math.max(0.2, r.radius + (r.maxRadius - r.radius) * progress);
            rv.mesh.scale.set(rad, rad, 1);
            rv.mat.color.setHex(r.color);
            rv.mat.opacity = Math.max(0, (r.ttl / r.maxTtl) * 0.85);
        }
        // Update floating damage/status popups
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.ttl -= dt;
            ft.sprite.position.y += ft.vy * dt;
            ft.sprite.material.opacity = Math.max(0, ft.ttl / ft.maxTtl);
            if (ft.ttl <= 0) {
                this.fxGroup.remove(ft.sprite);
                ft.sprite.material.map?.dispose();
                ft.sprite.material.dispose();
                this.floatingTexts.splice(i, 1);
            }
        }
        // Update aim reticle for live player
        if (player && player.alive && !isTitle && !player.inBulletHell) {
            this.aimLine.visible = true;
            this.aimDot.visible = true;
            const len = 5.5;
            const ex = player.x + player.aimX * len;
            const ez = player.z + player.aimZ * len;
            const posAttr = this.aimLine.geometry.attributes.position;
            posAttr.setXYZ(0, player.x, 0.14, player.z);
            posAttr.setXYZ(1, ex, 0.14, ez);
            posAttr.needsUpdate = true;
            this.aimDot.position.set(ex, 0.14, ez);
        }
        else {
            this.aimLine.visible = false;
            this.aimDot.visible = false;
        }
        // Camera tracking (Brawl-Stars fixed oblique top-down angle)
        if (isTitle) {
            const t = performance.now() * 0.00025;
            this.camera.position.set(Math.sin(t) * 18, 19, Math.cos(t) * 18 + 6);
            this.camera.lookAt(0, 0.5, 0);
        }
        else if (player) {
            this.camTarget.x += (player.x - this.camTarget.x) * Math.min(1, dt * 8);
            this.camTarget.z += (player.z - this.camTarget.z) * Math.min(1, dt * 8);
            let sx = 0;
            let sz = 0;
            if (this.shakeTime > 0) {
                this.shakeTime -= dt;
                sx = (Math.random() - 0.5) * this.shakeMag;
                sz = (Math.random() - 0.5) * this.shakeMag;
                if (this.shakeTime <= 0)
                    this.shakeMag = 0;
            }
            this.camera.position.set(this.camTarget.x + sx, 19.5, this.camTarget.z + 15.2 + sz);
            this.camera.lookAt(this.camTarget.x, 0.4, this.camTarget.z - 0.6);
            // Keep directional light shadow frustum centered on player
            this.dirLight.position.set(this.camTarget.x + 14, 28, this.camTarget.z + 12);
            this.dirLight.target.position.set(this.camTarget.x, 0, this.camTarget.z);
        }
        this.renderer.render(this.scene, this.camera);
    }
}
