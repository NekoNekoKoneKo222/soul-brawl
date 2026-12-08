import { Arena3D } from './arena3d.js';
import { sound } from './audio.js';
import { BulletHellMinigame } from './bulletHell.js';
import { characterRegistry } from './characterRegistry.js';
import { MAPS, SOUL_DEFS } from './data.js';
import { NetworkClient } from './network.js';
function parseHexColor(hex, fallback = 0xffffff) {
    if (!hex)
        return fallback;
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return Number.isFinite(n) ? n : fallback;
}
export class GameEngine {
    constructor(canvas) {
        this.screen = 'title';
        this.paused = false;
        this.selectedChar = 'sans';
        this.selectedMap = 'frostwood';
        this.playerCount = 10;
        this.fighters = [];
        this.player = null;
        this.projectiles = [];
        this.rings = [];
        this.dynamicObstacles = [];
        this.killLog = [];
        this.matchDuration = 300;
        this.timeRemaining = 300;
        this.elapsed = 0;
        this.judgementActive = false;
        this.judgementTimer = 0;
        this.judgementWarnings = [];
        this.poffCooldown = new Map();
        this.nextProjId = 1;
        this.gimmickHint = '';
        this.gimmickHintTimer = 0;
        this.netSyncTimer = 0;
        this.arena = new Arena3D(canvas);
        this.bulletHell = new BulletHellMinigame();
        this.network = new NetworkClient();
        this.online = false; this.onlineTargets = new Map();
        this.network.onState = state => this.applyOnlineState(state);
        this.resetProjectilePool();
        this.arena.buildMap(this.selectedMap);
    }
    resetProjectilePool(){
        this.projectiles=[];
        for (let i = 0; i < 140; i++) {
            this.projectiles.push({
                active: false,
                id: 0,
                ownerId: '',
                kind: 'bone',
                x: 0,
                y: 1,
                z: 0,
                vx: 0,
                vz: 0,
                radius: 0.4,
                damage: 0,
                resolveDamage: 0,
                ttl: 0,
                maxTtl: 1,
                pierce: false,
                color: 0xffffff,
                angle: 0,
                hitIds: new Set(),
            });
        }
    }
    selectMap(mapId) {
        this.selectedMap = mapId;
        if (this.screen === 'title') {
            this.arena.buildMap(mapId);
        }
    }
    startMatch(charId, mapId, count) {
        this.online = false;
        if (charId && characterRegistry.has(charId))
            this.selectedChar = charId;
        if (mapId)
            this.selectedMap = mapId;
        if (count)
            this.playerCount = count;
        this.screen = 'playing';
        this.paused = false;
        this.timeRemaining = this.matchDuration;
        this.elapsed = 0;
        this.judgementActive = false;
        this.judgementTimer = 0;
        this.judgementWarnings = [];
        this.poffCooldown.clear();
        this.killLog = [];
        this.rings = [];
        this.dynamicObstacles = [];
        this.gimmickHint = '';
        this.gimmickHintTimer = 0;
        this.bulletHell.stop();
        this.resetProjectilePool();
        this.arena.clearFighters();
        this.arena.buildMap(this.selectedMap);
        const map = MAPS[this.selectedMap];
        for (const zone of map.zones)
            if (zone.cooldown !== undefined)
                zone.cooldown = 0;
        const spawnRadius = map.halfSize - 7.5;
        const allIds = characterRegistry.ids();
        this.fighters = [];
        for (let i = 0; i < this.playerCount; i++) {
            const isPlayer = i === 0;
            const cid = isPlayer
                ? this.selectedChar
                : allIds[(i - 1) % allIds.length];
            const def = characterRegistry.get(cid);
            const angle = (i / this.playerCount) * Math.PI * 2 + (isPlayer ? Math.PI * 0.5 : 0);
            const sx = Math.cos(angle) * spawnRadius;
            const sz = Math.sin(angle) * spawnRadius;
            const f = {
                id: isPlayer ? 'player' : `bot_${i}`,
                name: isPlayer ? `あなた (${def.name})` : `${def.name} [CPU ${i}]`,
                charId: cid,
                isPlayer,
                x: sx,
                y: 0,
                z: sz,
                vx: 0,
                vz: 0,
                vy: 0,
                aimX: -Math.cos(angle),
                aimZ: -Math.sin(angle),
                hp: def.hp,
                maxHp: def.hp,
                resolve: 100,
                maxResolve: 100,
                ammo: def.maxAmmo,
                maxAmmo: def.maxAmmo,
                reloadTimer: 0,
                basicCd: 0,
                specialCd: 0,
                actCd: 0,
                dodgeCd: 0,
                ultCharge: 25,
                stamina: 100,
                alive: true,
                spared: false,
                kills: 0,
                mercies: 0,
                damageDealt: 0,
                actsLanded: 0,
                dodgesSuccess: 0,
                soulColor: 'red',
                soulTimer: 0,
                soulImmuneTimer: 0,
                decayTimer: 0,
                decayDps: 0,
                decayOwnerId: '',
                snareTimer: 0,
                burrowTimer: 0,
                invulnTimer: 1.5,
                hitFlashTimer: 0,
                inBush: false,
                onIce: false,
                inBulletHell: false,
                mercyAvailable: false,
                actResistance: {},
                animPhase: Math.random() * 6,
                facingLeft: false,
                aiTimer: 0.4 + Math.random() * 0.6,
                aiTargetId: null,
                aiStrafeDir: Math.random() < 0.5 ? 1 : -1,
                aiPatrolX: (Math.random() - 0.5) * 18,
                aiPatrolZ: (Math.random() - 0.5) * 18,
            };
            this.fighters.push(f);
            if (isPlayer)
                this.player = f;
        }
        this.pushKillLog(`バトル開始！ ステージ: ${map.name}`, false);
    }
    startOnline(state) {
        this.online=true; this.onlineTargets.clear(); this.screen='playing'; this.paused=false;
        this.selectedMap=state.mapId; this.playerCount=state.fighters.length; this.player=null;
        this.fighters=[]; this.projectiles=[]; this.rings=[]; this.dynamicObstacles=[];
        this.arena.clearFighters(); this.arena.buildMap(state.mapId); this.bulletHell.stop();
    }
    applyOnlineState(s) {
        if(!this.online)return;
        this.timeRemaining=s.timeRemaining; this.elapsed=s.elapsed; this.judgementActive=s.judgementActive;
        this.killLog=s.killLog; this.rings=s.rings; this.dynamicObstacles=s.dynamicObstacles;
        const previous=new Map(this.fighters.map(f=>[f.id,f]));
        this.fighters=s.fighters.map(f=>{
            const old=previous.get(f.id); const snap={...f,isPlayer:f.id===this.network.id};
            this.onlineTargets.set(f.id,{x:f.x,y:f.y,z:f.z});
            if(old&&old.alive&&f.alive&&Math.hypot(old.x-f.x,old.z-f.z)<5){snap.x=old.x;snap.z=old.z;snap.y=old.y;}
            return snap;
        });
        this.player=this.fighters.find(f=>f.isPlayer)||null;
        this.gimmickHint=this.player&&!this.player.alive?"脱落：試合終了まで観戦中":!this.network.connected?"再接続中…":"";
        if(this.player)this.selectedChar=this.player.charId;
        this.projectiles=s.projectiles;
        for(const e of s.effects||[])this.arena.spawnFloatingText(e.x,e.y,e.z,e.text,e.color);
        const bh=this.bulletHell;
        if(s.trial){
            if(!bh.active)bh.start(s.trial.soulColor,'online',s.trial.attackerName||'敵',0,()=>{});
            Object.assign(bh,s.trial); bh.timerEl.textContent=`${Math.max(0,bh.timeRemaining).toFixed(1)}s`; bh.render();
        }else if(bh.active)bh.stop();
        if(s.placements&&this.screen==='playing'&&this.player){
            this.onlinePlacement=s.placements.indexOf(this.player.id)+1;
            this.finishMatch();
        }
    }
    stepOnline(dt,input){
        if(this.screen==='playing'){
            const controls=this.paused?{moveX:0,moveZ:0,aimX:0,aimZ:0,firing:false}:input;
            this.network.tick(dt,controls);
            const a=1-Math.exp(-dt*22);
            for(const f of this.fighters){const t=this.onlineTargets.get(f.id);if(t){f.x+=(t.x-f.x)*a;f.y+=(t.y-f.y)*a;f.z+=(t.z-f.z)*a;}}
            // Short visual-only projectile extrapolation between server snapshots.
            for(const p of this.projectiles){p.x+=p.vx*dt;p.z+=p.vz*dt;}
        }
        this.arena.render(dt,this.fighters,this.player,this.projectiles,this.rings,this.dynamicObstacles,this.judgementActive,this.screen==='title');
    }
    getAliveCount() {
        let n = 0;
        for (const f of this.fighters)
            if (f.alive)
                n++;
        return n;
    }
    triggerJudgement() {
        if (this.judgementActive)
            return;
        this.judgementActive = true;
        this.judgementTimer = 2.0;
        this.pushKillLog('★ 審判イベント発動！必殺技チャージ1.5倍 ★', false);
        this.setGimmickHint('審判：水色は静止・橙は移動！必殺技チャージ1.5倍');
        sound.playJudgement();
        this.arena.addShake(0.6, 0.5);
    }
    triggerPlayerBulletHell(soulColor = 'blue', attackerName = '地下の試練') {
        if (!this.player || !this.player.alive || this.bulletHell.active)
            return;
        this.player.inBulletHell = true;
        this.applySoulColor(this.player, soulColor, 4.5, true);
        this.bulletHell.start(soulColor, 'trial', attackerName, 140, (res) => {
            if (!this.player)
                return;
            this.player.inBulletHell = false;
            if (res.perfect) {
                this.player.dodgesSuccess++;
                this.player.ultCharge = Math.min(100, this.player.ultCharge + 22);
                this.arena.spawnFloatingText(this.player.x, 3.2, this.player.z, '完全回避！', '#38e8ff');
                sound.playHeal();
            }
            else if (res.damageTaken > 0) {
                this.damageFighter(this.player, res.damageTaken, res.attackerId, false);
            }
        });
    }
    setGimmickHint(text) {
        this.gimmickHint = text;
        this.gimmickHintTimer = 4.0;
    }
    pushKillLog(text, isMercy) {
        this.killLog.unshift({ text, isMercy, time: this.elapsed });
        if (this.killLog.length > 5)
            this.killLog.pop();
    }
    spawnRing(x, z, radius, maxRadius, color, ttl, kind) {
        if (this.rings.length >= 28)
            this.rings.shift();
        this.rings.push({ x, z, radius, maxRadius, color, ttl, maxTtl: ttl, kind });
    }
    allocProjectile() {
        for (const p of this.projectiles) {
            if (!p.active) {
                p.active = true;
                p.id = this.nextProjId++;
                p.hitIds.clear();
                p.pierce = false;
                p.soulApply = undefined;
                p.triggersBulletHell = false;
                p.decayOnHit = false;
                p.snareOnHit = false;
                p.snareDuration = undefined;
                return p;
            }
        }
        return null;
    }
    step(dt, input) {
        if(this.online){this.stepOnline(dt,input);return;}
        if (this.screen !== 'playing' || this.paused) {
            this.arena.render(dt, this.fighters, this.player, this.projectiles, this.rings, this.dynamicObstacles, this.judgementActive, this.screen === 'title');
            return;
        }
        this.elapsed += dt;
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        if (this.gimmickHintTimer > 0) {
            this.gimmickHintTimer -= dt;
            if (this.gimmickHintTimer <= 0)
                this.gimmickHint = '';
        }
        if (this.selectedMap === 'goldenhall' && !this.judgementActive && this.timeRemaining <= 60) {
            this.triggerJudgement();
        }
        if (this.judgementActive) {
            this.judgementTimer -= dt;
            if (this.judgementTimer <= 0) {
                this.judgementTimer = this.timeRemaining <= 15 ? 1.4 : 2.6;
                const alive = this.fighters.filter(f => f.alive && !f.inBulletHell);
                for (const target of alive) {
                    const rule = ['normal', 'cyan', 'orange'][Math.floor(Math.random() * 3)];
                    const color = rule === 'cyan' ? 0x38e8ff : rule === 'orange' ? 0xff9422 : 0xffe600;
                    this.judgementWarnings.push({ x: target.x, z: target.z, remaining: 0.95, rule });
                    this.spawnRing(target.x, target.z, 2.5, 2.5, color, 0.95, 'judgement');
                }
            }
            for (let i = this.judgementWarnings.length - 1; i >= 0; i--) {
                const w = this.judgementWarnings[i];
                w.remaining -= dt;
                if (w.remaining > 0)
                    continue;
                this.judgementWarnings.splice(i, 1);
                const p = this.allocProjectile();
                if (!p)
                    continue;
                Object.assign(p, { ownerId: 'judgement', kind: 'judgement', x: w.x, y: 1.4, z: w.z, vx: 0, vz: 0, radius: 1.6, damage: 280, resolveDamage: 12, ttl: 0.45, maxTtl: 0.45, pierce: true, color: w.rule === 'cyan' ? 0x38e8ff : w.rule === 'orange' ? 0xff9422 : 0xffe600, angle: 0 });
            }
        }
        if (this.bulletHell.active) {
            this.bulletHell.update(dt, input);
        }
        for (let i = this.dynamicObstacles.length - 1; i >= 0; i--) {
            const obs = this.dynamicObstacles[i];
            if (obs.ttl !== undefined) {
                obs.ttl -= dt;
                if (obs.ttl <= 0)
                    this.dynamicObstacles.splice(i, 1);
            }
        }
        const map = MAPS[this.selectedMap];
        for (const z of map.zones) {
            if (z.cooldown && z.cooldown > 0)
                z.cooldown = Math.max(0, z.cooldown - dt);
        }
        for (const f of this.fighters) {
            if (!f.alive)
                continue;
            this.updateFighter(f, dt, f.isPlayer ? input : this.computeBotInput(f, dt));
        }
        this.updateProjectiles(dt);
        for (let i = this.rings.length - 1; i >= 0; i--) {
            this.rings[i].ttl -= dt;
            if (this.rings[i].ttl <= 0)
                this.rings.splice(i, 1);
        }
        this.netSyncTimer += dt;
        if (this.netSyncTimer >= 0.05 && this.player) {
            this.netSyncTimer = 0;
            this.network.sendPlayerState({
                x: this.player.x,
                z: this.player.z,
                hp: this.player.hp,
                resolve: this.player.resolve,
                aimX: this.player.aimX,
                aimZ: this.player.aimZ,
            });
        }
        const aliveCount = this.getAliveCount();
        if ((this.player && !this.player.alive) || aliveCount <= 1 || this.timeRemaining <= 0) {
            this.finishMatch();
        }
        this.arena.render(dt, this.fighters, this.player, this.projectiles, this.rings, this.dynamicObstacles, this.judgementActive, false);
    }
    updateFighter(f, dt, inp) {
        const def = characterRegistry.get(f.charId);
        const map = MAPS[this.selectedMap];
        f.animPhase += dt;
        // Data-driven passive: low_hp_haste
        const hpRatio = f.hp / f.maxHp;
        const hasteMult = def.passive.type === 'low_hp_haste' ? 1 + (1 - hpRatio) * def.passive.value : 1;
        const ultRate = this.judgementActive ? 1.5 : 1.0;
        if (f.basicCd > 0)
            f.basicCd = Math.max(0, f.basicCd - dt * hasteMult);
        if (f.specialCd > 0)
            f.specialCd = Math.max(0, f.specialCd - dt);
        if (f.actCd > 0)
            f.actCd = Math.max(0, f.actCd - dt);
        if (f.dodgeCd > 0)
            f.dodgeCd = Math.max(0, f.dodgeCd - dt);
        if (f.invulnTimer > 0)
            f.invulnTimer = Math.max(0, f.invulnTimer - dt);
        if (f.hitFlashTimer > 0)
            f.hitFlashTimer = Math.max(0, f.hitFlashTimer - dt);
        if (f.snareTimer > 0)
            f.snareTimer = Math.max(0, f.snareTimer - dt);
        if (f.burrowTimer > 0)
            f.burrowTimer = Math.max(0, f.burrowTimer - dt);
        if (f.soulImmuneTimer > 0)
            f.soulImmuneTimer = Math.max(0, f.soulImmuneTimer - dt);
        f.ultCharge = Math.min(100, f.ultCharge + dt * 2.2 * ultRate);
        f.stamina = Math.min(100, f.stamina + dt * (def.passive.type === 'stamina_dodge' ? 14 : 22));
        if (f.ammo < f.maxAmmo) {
            f.reloadTimer += dt * hasteMult;
            if (f.reloadTimer >= def.reloadTime) {
                f.reloadTimer = 0;
                f.ammo++;
            }
        }
        if (f.soulColor !== 'red' && !f.inBulletHell) {
            f.soulTimer -= dt;
            if (f.soulTimer <= 0) {
                f.soulColor = 'red';
                f.soulImmuneTimer = 6.0;
            }
        }
        if (f.decayTimer > 0 && !f.inBulletHell) {
            f.decayTimer -= dt;
            f.hp -= f.decayDps * dt;
            if (f.hp <= 0) {
                this.eliminateFighter(f, f.decayOwnerId, false);
                return;
            }
        }
        if (f.inBulletHell) {
            f.vx = 0;
            f.vz = 0;
            return;
        }
        if (inp.autoAim) {
            const target = this.findNearestEnemy(f, 18);
            if (target) {
                const dx = target.x - f.x;
                const dz = target.z - f.z;
                const len = Math.max(0.01, Math.hypot(dx, dz));
                f.aimX = dx / len;
                f.aimZ = dz / len;
            }
        }
        else if (Math.hypot(inp.aimX, inp.aimZ) > 0.05) {
            const len = Math.hypot(inp.aimX, inp.aimZ);
            f.aimX = inp.aimX / len;
            f.aimZ = inp.aimZ / len;
        }
        if (Math.abs(f.aimX) > 0.1)
            f.facingLeft = f.aimX < 0;
        f.inBush = false;
        f.onIce = false;
        for (const z of map.zones) {
            const inside = Math.abs(f.x - z.x) <= z.w / 2 && Math.abs(f.z - z.z) <= z.d / 2;
            if (!inside)
                continue;
            if (z.kind === 'bush')
                f.inBush = true;
            if (z.kind === 'ice')
                f.onIce = true;
            if (z.kind === 'healpad' && (!z.cooldown || z.cooldown <= 0)) {
                f.hp = Math.min(f.maxHp, f.hp + 260 * dt);
            }
            if (z.kind === 'switch' && (!z.cooldown || z.cooldown <= 0)) {
                z.cooldown = 10;
                f.ultCharge = Math.min(100, f.ultCharge + 25);
                this.spawnRing(z.x, z.z, 0.4, 4.5, 0x38e8ff, 0.6, 'ult');
                if (f.isPlayer) {
                    this.setGimmickHint('パズルスイッチ起動！必殺技ゲージ +25%');
                    sound.playHeal();
                }
            }
        }
        if (this.selectedMap === 'frostwood') {
            map.obstacles.forEach((o, i) => {
                if (o.kind !== 'snowpoff' || Math.hypot(f.x - o.x, f.z - o.z) > 2.8 || (this.poffCooldown.get(i) ?? 0) > this.elapsed)
                    return;
                this.poffCooldown.set(i, this.elapsed + 20);
                const roll = Math.random();
                if (roll < 0.5) {
                    f.hp = Math.min(f.maxHp, f.hp + 550);
                    this.spawnRing(o.x, o.z, 0.4, 3, 0x2cff60, 0.5, 'heal');
                    if (f.isPlayer)
                        this.setGimmickHint('雪の山：回復 +550');
                }
                else if (roll < 0.85) {
                    f.ultCharge = Math.min(100, f.ultCharge + 20);
                    this.spawnRing(o.x, o.z, 0.4, 3, 0xffe600, 0.5, 'ult');
                    if (f.isPlayer)
                        this.setGimmickHint('雪の山：必殺技ゲージ +20%');
                }
                else {
                    this.spawnRing(o.x, o.z, 0.4, 3, 0x38e8ff, 0.5, 'warp');
                    if (f.isPlayer)
                        this.setGimmickHint('雪の山：からっぽ！');
                }
            });
        }
        let moveSpeed = def.speed * (f.burrowTimer > 0 ? 1.55 : 1.0);
        if (f.snareTimer > 0)
            moveSpeed *= 0.22;
        let mx = inp.moveX;
        let mz = inp.moveZ;
        const mLen = Math.hypot(mx, mz);
        if (mLen > 1) {
            mx /= mLen;
            mz /= mLen;
        }
        if (f.soulColor === 'green') {
            mx = 0;
            mz = 0;
        }
        if (f.soulColor === 'purple') {
            mz *= 0.35;
        }
        if (f.soulColor === 'blue' || f.y > 0) {
            if (f.y <= 0 && inp.dodgePressed) {
                f.vy = 10.5;
                sound.playDodge();
            }
            f.vy -= 26 * dt;
            f.y += f.vy * dt;
            if (f.y < 0) {
                f.y = 0;
                f.vy = 0;
            }
        }
        const accel = f.onIce ? 3.2 : 18.0;
        f.vx += (mx * moveSpeed - f.vx) * Math.min(1, dt * accel);
        f.vz += (mz * moveSpeed - f.vz) * Math.min(1, dt * accel);
        f.x += f.vx * dt;
        f.z += f.vz * dt;
        const bound = map.halfSize - def.radius - 0.3;
        f.x = Math.max(-bound, Math.min(bound, f.x));
        f.z = Math.max(-bound, Math.min(bound, f.z));
        const allObstacles = [...map.obstacles, ...this.dynamicObstacles];
        for (const o of allObstacles) {
            const halfW = o.w / 2 + def.radius;
            const halfD = o.d / 2 + def.radius;
            const dx = f.x - o.x;
            const dz = f.z - o.z;
            if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
                const penX = halfW - Math.abs(dx);
                const penZ = halfD - Math.abs(dz);
                if (penX < penZ) {
                    f.x += dx >= 0 ? penX : -penX;
                }
                else {
                    f.z += dz >= 0 ? penZ : -penZ;
                }
            }
        }
        if (inp.firing && f.basicCd <= 0 && f.ammo > 0) {
            this.performBasicAttack(f);
        }
        if (inp.specialPressed && f.specialCd <= 0) {
            this.performSpecial(f);
        }
        if (inp.ultPressed && f.ultCharge >= 100) {
            this.performUltimate(f);
        }
        if (inp.actPressed && f.actCd <= 0) {
            this.performAct(f);
        }
        if (inp.mercyPressed) {
            this.performMercy(f);
        }
        if (inp.dodgePressed && f.dodgeCd <= 0 && f.soulColor !== 'blue') {
            this.performDodge(f, mx, mz);
        }
        if (f.soulColor === 'yellow' && inp.firing && f.basicCd <= 0.1) {
            const p = this.allocProjectile();
            if (p) {
                p.ownerId = f.id;
                p.kind = 'yellowShot';
                p.x = f.x + f.aimX * 1.1;
                p.y = 1.1;
                p.z = f.z + f.aimZ * 1.1;
                p.vx = f.aimX * 28;
                p.vz = f.aimZ * 28;
                p.radius = 0.55;
                p.damage = 120;
                p.resolveDamage = 0;
                p.ttl = 0.5;
                p.maxTtl = 0.5;
                p.color = 0xffe600;
                p.angle = Math.atan2(f.aimZ, f.aimX);
            }
        }
    }
    // Fully data-driven basic attack from character.json
    performBasicAttack(f) {
        const def = characterRegistry.get(f.charId);
        const atk = def.basicAttack;
        f.ammo--;
        f.basicCd = def.basicCooldown;
        const baseAngle = Math.atan2(f.aimZ, f.aimX);
        const count = Math.max(1, atk.count);
        const color = parseHexColor(atk.color, 0xffffff);
        for (let i = 0; i < count; i++) {
            const offset = count === 1 ? 0 : (i - (count - 1) / 2) * atk.spreadAngle;
            this.fireProj(f, atk.kind, baseAngle + offset, atk.speed, atk.damage, atk.ttl, color, {
                pierce: Boolean(atk.pierce),
                decayOnHit: Boolean(atk.decayOnHit),
            });
        }
        if (f.isPlayer)
            sound.playShoot(atk.sfx || atk.kind);
    }
    // Fully data-driven special ability from character.json
    performSpecial(f) {
        const def = characterRegistry.get(f.charId);
        const sp = def.special;
        f.specialCd = sp.cooldown;
        const map = MAPS[this.selectedMap];
        const bound = map.halfSize - 1.5;
        const color = parseHexColor(sp.color, 0x38e8ff);
        if (sp.type === 'teleport') {
            const dist = sp.distance ?? 6.8;
            this.spawnRing(f.x, f.z, 0.3, 1.8, color, 0.35, 'warp');
            f.x = Math.max(-bound, Math.min(bound, f.x + f.aimX * dist));
            f.z = Math.max(-bound, Math.min(bound, f.z + f.aimZ * dist));
            f.invulnTimer = Math.max(f.invulnTimer, 0.35);
            this.spawnRing(f.x, f.z, 0.3, 2.0, color, 0.4, 'warp');
            if (f.isPlayer)
                sound.playWarp();
        }
        else if (sp.type === 'wall') {
            const dist = sp.distance ?? 3.8;
            const wx = Math.max(-bound, Math.min(bound, f.x + f.aimX * dist));
            const wz = Math.max(-bound, Math.min(bound, f.z + f.aimZ * dist));
            const horiz = Math.abs(f.aimZ) > Math.abs(f.aimX);
            const w = sp.wallWidth ?? 5.2;
            const d = sp.wallDepth ?? 1.1;
            this.dynamicObstacles.push({
                x: wx,
                z: wz,
                w: horiz ? w : d,
                d: horiz ? d : w,
                h: 2.5,
                kind: 'bonewall',
                ttl: sp.wallTtl ?? 5.5,
                ownerId: f.id,
            });
            this.spawnRing(wx, wz, 0.5, 2.8, color, 0.4, 'ult');
            if (f.isPlayer)
                sound.playShoot(sp.sfx || 'bone');
        }
        else if (sp.type === 'dash') {
            const speed = sp.distance ?? 26;
            f.vx = f.aimX * speed;
            f.vz = f.aimZ * speed;
            f.invulnTimer = Math.max(f.invulnTimer, 0.3);
            const baseAngle = Math.atan2(f.aimZ, f.aimX);
            this.fireProj(f, 'spear', baseAngle, speed, sp.damage ?? 720, 0.32, color, { pierce: true });
            this.spawnRing(f.x, f.z, 0.4, 2.8, color, 0.35, 'warp');
            if (f.isPlayer)
                sound.playDodge();
        }
        else if (sp.type === 'heal') {
            const mult = def.passive.type === 'low_hp_heal' && f.hp <= f.maxHp * 0.5 ? def.passive.value : 1.0;
            const healAmt = Math.round((sp.healAmount ?? 900) * mult);
            f.hp = Math.min(f.maxHp, f.hp + healAmt);
            this.spawnRing(f.x, f.z, 0.5, 6.0, color, 0.55, 'heal');
            this.arena.spawnFloatingText(f.x, 3.0, f.z, `+${healAmt}`, '#2cff60');
            if (f.isPlayer)
                sound.playHeal();
        }
        else if (sp.type === 'snare') {
            const baseAngle = Math.atan2(f.aimZ, f.aimX);
            this.fireProj(f, 'vine', baseAngle, 18, sp.damage ?? 420, 0.85, color, {
                snareOnHit: true,
                snareDuration: sp.snareDuration ?? 2.0,
                soulApply: sp.soulApply,
            });
            if (f.isPlayer)
                sound.playShoot(sp.sfx || 'seed');
        }
    }
    // Fully data-driven ultimate from character.json
    performUltimate(f) {
        const def = characterRegistry.get(f.charId);
        const ult = def.ultimate;
        f.ultCharge = 0;
        const baseAngle = Math.atan2(f.aimZ, f.aimX);
        const color = parseHexColor(ult.color, 0xffe600);
        this.spawnRing(f.x, f.z, 0.5, 7.5, 0xffe600, 0.65, 'ult');
        if (f.isPlayer) {
            sound.playUlt();
            this.arena.addShake(0.45, 0.35);
        }
        const count = Math.max(1, ult.count);
        for (let i = 0; i < count; i++) {
            const angle = ult.pattern === 'ring'
                ? (i / count) * Math.PI * 2
                : baseAngle + (count === 1 ? 0 : (i - (count - 1) / 2) * ult.spreadAngle);
            this.fireProj(f, ult.kind, angle, ult.speed, ult.damage, ult.ttl, color, {
                pierce: Boolean(ult.pierce),
                soulApply: ult.soulApply,
                triggersBulletHell: Boolean(ult.triggersBulletHell),
                decayOnHit: Boolean(ult.decayOnHit),
            });
        }
    }
    // Fully data-driven ACT from character.json
    performAct(f) {
        const def = characterRegistry.get(f.charId);
        f.actCd = def.act.cooldown;
        const range = 9.5;
        this.spawnRing(f.x, f.z, 0.6, range, 0xff9422, 0.45, 'act');
        if (f.isPlayer)
            sound.playAct();
        let landed = false;
        for (const target of this.fighters) {
            if (!target.alive || target.id === f.id || target.inBulletHell)
                continue;
            const dist = Math.hypot(target.x - f.x, target.z - f.z);
            if (dist > range)
                continue;
            const stacks = target.actResistance[f.id] || 0;
            const resistMult = Math.max(0.35, 1 - stacks * 0.2);
            const actBoost = def.passive.type === 'act_boost' ? def.passive.value : 1.0;
            const hpBonus = target.hp < target.maxHp * 0.65 ? 1.25 : 1.0;
            const reduction = Math.round(def.act.resolveDamage * actBoost * hpBonus * resistMult);
            target.actResistance[f.id] = stacks + 1;
            target.resolve = Math.max(0, target.resolve - reduction);
            if (target.resolve <= 0)
                target.mercyAvailable = true;
            f.actsLanded++;
            f.ultCharge = Math.min(100, f.ultCharge + 10);
            landed = true;
            this.arena.spawnFloatingText(target.x, 3.1, target.z, `${def.act.name}! -${reduction}`, '#ffe600');
        }
        if (!landed && f.isPlayer) {
            this.arena.spawnFloatingText(f.x, 3.0, f.z, `${def.act.name} (距離不足)`, '#a8b4cc');
        }
    }
    performMercy(f) {
        const range = 10.5;
        let sparedAny = false;
        for (const target of this.fighters) {
            if (!target.alive || target.id === f.id || !target.mercyAvailable)
                continue;
            if (Math.hypot(target.x - f.x, target.z - f.z) <= range) {
                this.spawnRing(target.x, target.z, 0.5, 4.5, 0x2cff60, 0.6, 'mercy');
                this.arena.spawnFloatingText(target.x, 3.4, target.z, 'MERCY!', '#2cff60');
                this.eliminateFighter(target, f.id, true);
                sparedAny = true;
            }
        }
        if (sparedAny) {
            sound.playMercy();
        }
        else if (f.isPlayer) {
            this.arena.spawnFloatingText(f.x, 3.0, f.z, '戦意0の敵が近くにいません', '#9aa8c4');
        }
    }
    performDodge(f, mx, mz) {
        const def = characterRegistry.get(f.charId);
        f.dodgeCd = def.dodgeCooldown;
        const dx = Math.hypot(mx, mz) > 0.1 ? mx : f.aimX;
        const dz = Math.hypot(mx, mz) > 0.1 ? mz : f.aimZ;
        const len = Math.max(0.01, Math.hypot(dx, dz));
        f.vx = (dx / len) * 20;
        f.vz = (dz / len) * 20;
        f.invulnTimer = Math.max(f.invulnTimer, 0.36);
        if (def.passive.type === 'burrow_dodge') {
            f.burrowTimer = def.passive.value;
            f.invulnTimer = def.passive.value;
        }
        this.spawnRing(f.x, f.z, 0.3, 1.8, 0xffffff, 0.3, 'warp');
        if (f.isPlayer)
            sound.playDodge();
    }
    fireProj(owner, kind, angle, speed, damage, ttl, color, opts) {
        const p = this.allocProjectile();
        if (!p)
            return;
        p.ownerId = owner.id;
        p.kind = kind;
        p.x = owner.x + Math.cos(angle) * 1.1;
        p.y = 1.1;
        p.z = owner.z + Math.sin(angle) * 1.1;
        p.vx = Math.cos(angle) * speed;
        p.vz = Math.sin(angle) * speed;
        p.radius = kind === 'laser' ? 0.95 : kind === 'vine' ? 0.75 : 0.48;
        p.damage = damage;
        p.resolveDamage = 4;
        p.ttl = ttl;
        p.maxTtl = ttl;
        p.color = color;
        p.angle = angle;
        Object.assign(p, opts);
    }
    updateProjectiles(dt) {
        const map = MAPS[this.selectedMap];
        const allObstacles = [...map.obstacles, ...this.dynamicObstacles];
        for (const p of this.projectiles) {
            if (!p.active)
                continue;
            p.ttl -= dt;
            if (p.ttl <= 0) {
                p.active = false;
                continue;
            }
            p.x += p.vx * dt;
            p.z += p.vz * dt;
            if (p.kind === 'yellowShot') {
                for (const other of this.projectiles) {
                    if (!other.active || other.ownerId === p.ownerId || other.kind === 'yellowShot')
                        continue;
                    if (Math.hypot(other.x - p.x, other.z - p.z) < p.radius + other.radius + 0.3) {
                        other.active = false;
                        p.active = false;
                        this.spawnRing(p.x, p.z, 0.2, 1.4, 0xffe600, 0.25, 'hit');
                        break;
                    }
                }
                if (!p.active)
                    continue;
            }
            if (Math.abs(p.x) > map.halfSize || Math.abs(p.z) > map.halfSize) {
                p.active = false;
                continue;
            }
            if (p.kind !== 'laser' && p.kind !== 'judgement') {
                let blocked = false;
                for (const o of allObstacles) {
                    if (Math.abs(p.x - o.x) < o.w / 2 + p.radius * 0.4 && Math.abs(p.z - o.z) < o.d / 2 + p.radius * 0.4) {
                        blocked = true;
                        break;
                    }
                }
                if (blocked) {
                    p.active = false;
                    continue;
                }
            }
            for (const f of this.fighters) {
                if (!f.alive || f.id === p.ownerId || f.inBulletHell || p.hitIds.has(f.id))
                    continue;
                const def = characterRegistry.get(f.charId);
                const dist = Math.hypot(f.x - p.x, f.z - p.z);
                if (dist > def.radius + p.radius)
                    continue;
                p.hitIds.add(f.id);
                const speed = Math.hypot(f.vx, f.vz);
                if (p.kind === 'judgement' && ((p.color === 0x38e8ff && speed < 0.8) || (p.color === 0xff9422 && speed > 2.5))) {
                    f.dodgesSuccess++;
                    continue;
                }
                if (f.soulColor === 'cyan' && speed < 0.8 && (p.soulApply || p.triggersBulletHell)) {
                    this.arena.spawnFloatingText(f.x, 3.0, f.z, '水色回避!', '#38e8ff');
                    f.dodgesSuccess++;
                    continue;
                }
                if (f.soulColor === 'orange' && speed > 2.5 && (p.soulApply || p.triggersBulletHell)) {
                    this.arena.spawnFloatingText(f.x, 3.0, f.z, 'オレンジ回避!', '#ff9422');
                    f.dodgesSuccess++;
                    continue;
                }
                if (f.soulColor === 'green') {
                    const toProjX = p.x - f.x;
                    const toProjZ = p.z - f.z;
                    const dot = toProjX * f.aimX + toProjZ * f.aimZ;
                    if (dot > 0) {
                        this.arena.spawnFloatingText(f.x, 3.0, f.z, 'ガード!', '#2cff60');
                        if (f.isPlayer)
                            sound.playBhBlock();
                        if (!p.pierce)
                            p.active = false;
                        continue;
                    }
                }
                if (f.invulnTimer > 0)
                    continue;
                if (def.passive.type === 'stamina_dodge' && f.stamina >= def.passive.value) {
                    f.stamina -= def.passive.value;
                    f.invulnTimer = 0.25;
                    f.dodgesSuccess++;
                    this.arena.spawnFloatingText(f.x, 3.0, f.z, 'MISS!', '#38e8ff');
                    if (f.isPlayer)
                        sound.playDodge();
                    if (!p.pierce)
                        p.active = false;
                    continue;
                }
                if (p.soulApply) {
                    this.applySoulColor(f, p.soulApply, 4.5, false);
                }
                if (p.triggersBulletHell && f.isPlayer && !this.bulletHell.active) {
                    const attacker = this.fighters.find((x) => x.id === p.ownerId);
                    this.triggerPlayerBulletHell(p.soulApply || 'red', attacker ? attacker.name : '敵');
                    if (!p.pierce)
                        p.active = false;
                    continue;
                }
                if (p.snareOnHit)
                    f.snareTimer = p.snareDuration ?? 2.0;
                if (p.decayOnHit) {
                    f.decayTimer = 3.0;
                    f.decayDps = 75;
                    f.decayOwnerId = p.ownerId;
                }
                this.damageFighter(f, p.damage, p.ownerId, true);
                if (!p.pierce) {
                    p.active = false;
                    break;
                }
            }
        }
    }
    applySoulColor(f, color, duration, force) {
        if (!force && f.soulImmuneTimer > 0)
            return;
        f.soulColor = color;
        f.soulTimer = duration;
        if (f.isPlayer) {
            sound.playSoulShift();
            this.arena.spawnFloatingText(f.x, 3.3, f.z, SOUL_DEFS[color].name, SOUL_DEFS[color].hex);
        }
    }
    damageFighter(target, amount, attackerId, chargeUlt) {
        target.hp = Math.max(0, target.hp - amount);
        target.hitFlashTimer = 0.14;
        this.arena.spawnFloatingText(target.x, 2.8, target.z, `-${Math.round(amount)}`, '#ff4858');
        const attacker = this.fighters.find((x) => x.id === attackerId);
        if (attacker) {
            attacker.damageDealt += amount;
            if (chargeUlt) {
                const mult = this.judgementActive ? 1.5 : 1.0;
                attacker.ultCharge = Math.min(100, attacker.ultCharge + (amount / 45) * mult);
            }
        }
        if (target.isPlayer) {
            sound.playHit();
            this.arena.addShake(0.32, 0.18);
        }
        if (target.hp <= 0) {
            this.eliminateFighter(target, attackerId, false);
        }
    }
    eliminateFighter(target, killerId, isMercy) {
        if (!target.alive)
            return;
        target.alive = false;
        target.spared = isMercy;
        const killer = this.fighters.find((x) => x.id === killerId);
        if (killer) {
            if (isMercy)
                killer.mercies++;
            else
                killer.kills++;
        }
        const killerName = killer ? killer.name : killerId === 'judgement' ? '黄金の審判' : '地下世界';
        if (isMercy) {
            this.pushKillLog(`${killerName} が ${target.name} にMERCY！`, true);
        }
        else {
            this.pushKillLog(`${killerName} が ${target.name} を撃破！`, false);
            sound.playKO();
        }
        this.spawnRing(target.x, target.z, 0.4, 3.6, isMercy ? 0x2cff60 : 0xff3040, 0.55, isMercy ? 'mercy' : 'hit');
    }
    findNearestEnemy(f, maxDist) {
        let best = null;
        let bestD = maxDist;
        for (const other of this.fighters) {
            if (!other.alive || other.id === f.id || other.inBulletHell)
                continue;
            const d = Math.hypot(other.x - f.x, other.z - f.z);
            if (other.inBush && d > 7.0)
                continue;
            if (d < bestD) {
                bestD = d;
                best = other;
            }
        }
        return best;
    }
    computeBotInput(f, dt) {
        const def = characterRegistry.get(f.charId);
        const inp = {
            moveX: 0,
            moveZ: 0,
            aimX: f.aimX,
            aimZ: f.aimZ,
            firing: false,
            specialPressed: false,
            ultPressed: false,
            actPressed: false,
            mercyPressed: false,
            dodgePressed: false,
            autoAim: false,
        };
        f.aiTimer -= dt;
        if (f.aiTimer <= 0) {
            f.aiTimer = 0.65 + Math.random() * 0.7;
            f.aiStrafeDir = Math.random() < 0.5 ? 1 : -1;
            f.aiPatrolX = (Math.random() - 0.5) * 32;
            f.aiPatrolZ = (Math.random() - 0.5) * 32;
        }
        const target = this.findNearestEnemy(f, 22);
        if (!target) {
            const dx = f.aiPatrolX - f.x;
            const dz = f.aiPatrolZ - f.z;
            const len = Math.max(0.1, Math.hypot(dx, dz));
            inp.moveX = dx / len;
            inp.moveZ = dz / len;
            return inp;
        }
        const dx = target.x - f.x;
        const dz = target.z - f.z;
        const dist = Math.max(0.1, Math.hypot(dx, dz));
        const nx = dx / dist;
        const nz = dz / dist;
        inp.aimX = nx;
        inp.aimZ = nz;
        const ideal = def.special.type === 'dash' ? 6.5 : 11.5;
        if (dist > ideal + 2) {
            inp.moveX = nx;
            inp.moveZ = nz;
        }
        else if (dist < ideal - 2) {
            inp.moveX = -nx;
            inp.moveZ = -nz;
        }
        else {
            inp.moveX = -nz * f.aiStrafeDir;
            inp.moveZ = nx * f.aiStrafeDir;
        }
        if (target.mercyAvailable && dist < 9.5) {
            inp.mercyPressed = true;
        }
        if (dist < 8.5 && f.actCd <= 0 && Math.random() < (def.passive.type === 'act_boost' ? 0.06 : 0.02)) {
            inp.actPressed = true;
        }
        if (dist < 15.5) {
            inp.firing = true;
        }
        if (f.specialCd <= 0 && (f.hp < f.maxHp * 0.55 || dist < 11)) {
            if (Math.random() < 0.03)
                inp.specialPressed = true;
        }
        if (f.ultCharge >= 100 && dist < 13) {
            inp.ultPressed = true;
        }
        if (f.dodgeCd <= 0 && f.hp < f.maxHp * 0.4 && Math.random() < 0.03) {
            inp.dodgePressed = true;
        }
        return inp;
    }
    finishMatch() {
        if (this.screen === 'gameover')
            return;
        this.screen = 'gameover';
        this.bulletHell.stop();
        const p = this.player;
        const alive = this.getAliveCount();
        const victory = this.online ? this.onlinePlacement === 1 : p.alive && (alive <= 1 || this.timeRemaining <= 0);
        const placement = this.online ? this.onlinePlacement : victory ? 1 : Math.min(this.playerCount, alive + 1);
        let routeName = '中立ルート (NEUTRAL)';
        let routeType = 'neutral';
        let routeDesc = '戦いと思いやり、その狭間で地下世界を生き抜いた。';
        if (p.kills === 0 && (p.mercies > 0 || p.actsLanded >= 2)) {
            routeName = '平和ルート (PACIFIST)';
            routeType = 'pacifist';
            routeDesc = '誰も倒さず、ACTとMERCYで地下世界に優しさを示した！';
        }
        else if (p.kills >= 3 && p.mercies === 0) {
            routeName = 'Gルート (GENOCIDE)';
            routeType = 'conquest';
            routeDesc = '圧倒的な火力と弾幕で地下アリーナを完全に制圧した！';
        }
        this.onGameOver?.({
            victory,
            placement,
            totalPlayers: this.playerCount,
            kills: p.kills,
            mercies: p.mercies,
            damageDealt: Math.round(p.damageDealt),
            actsLanded: p.actsLanded,
            dodgesSuccess: p.dodgesSuccess,
            timeSurvived: Math.round(this.elapsed),
            routeName,
            routeType,
            routeDesc,
        });
    }
}
