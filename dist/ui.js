import { sound } from './audio.js';
import { characterRegistry, createProceduralFallbackSpriteDataUrl } from './characterRegistry.js';
import { MAPS, SOUL_DEFS } from './data.js';
import { loadSetting, saveSetting } from './platform.js';
export class UIController {
    constructor(engine) {
        // Screen elements
        this.titleScreen = document.getElementById('title-screen');
        this.hudEl = document.getElementById('hud');
        this.touchControlsEl = document.getElementById('touch-controls');
        this.modalOverlay = document.getElementById('modal-overlay');
        this.modalCard = document.getElementById('modal-card');
        // Title controls
        this.charCardsEl = document.getElementById('char-cards');
        this.charDetailEl = document.getElementById('char-detail');
        this.mapButtonsEl = document.getElementById('map-buttons');
        this.mapDescEl = document.getElementById('map-desc');
        this.countButtonsEl = document.getElementById('count-buttons');
        this.roomInput = document.getElementById('room-code-input');
        this.roomStatus = document.getElementById('room-status');
        // HUD elements
        this.hudAlive = document.getElementById('hud-alive');
        this.hudKo = document.getElementById('hud-ko');
        this.hudMercy = document.getElementById('hud-mercy');
        this.hudTimer = document.getElementById('hud-timer');
        this.soulDot = document.getElementById('soul-dot');
        this.soulText = document.getElementById('soul-mode-text');
        this.eventBanner = document.getElementById('event-banner');
        this.gimmickHint = document.getElementById('hud-gimmick-hint');
        this.killLogEl = document.getElementById('kill-log');
        this.barHp = document.getElementById('bar-hp');
        this.valHp = document.getElementById('val-hp');
        this.barResolve = document.getElementById('bar-resolve');
        this.valResolve = document.getElementById('val-resolve');
        this.barStamina = document.getElementById('bar-stamina');
        this.valStamina = document.getElementById('val-stamina');
        this.ammoSlotsEl = document.getElementById('ammo-slots');
        this.slotSpecial = document.getElementById('slot-special');
        this.cdSpecial = document.getElementById('cd-special');
        this.slotUlt = document.getElementById('slot-ult');
        this.cdUlt = document.getElementById('cd-ult');
        this.slotAct = document.getElementById('slot-act');
        this.cdAct = document.getElementById('cd-act');
        this.slotMercy = document.getElementById('slot-mercy');
        this.slotDodge = document.getElementById('slot-dodge');
        this.cdDodge = document.getElementById('cd-dodge');
        // Input state
        this.keys = new Set();
        this.mouseDown = false;
        this.mouseX = window.innerWidth / 2;
        this.mouseY = window.innerHeight / 2;
        this.pendingSpecial = false;
        this.pendingUlt = false;
        this.pendingAct = false;
        this.pendingMercy = false;
        this.pendingDodge = false;
        this.pendingAutoAim = false;
        // Dual-stick touch state
        this.touchEnabled = false;
        this.leftTouchId = null;
        this.rightTouchId = null;
        this.joyLeftX = 0;
        this.joyLeftZ = 0;
        this.joyRightX = 0;
        this.joyRightZ = 0;
        this.rightTouchStartTime = 0;
        this.rightMoved = false;
        this.quality = 'high';
        this.engine = engine; this.fillCPU=true;
        this.engine.onGameOver = (summary) => this.showResults(summary);
        this.engine.network.setStatusListener((text) => {
            this.roomStatus.textContent = text;
        });
        this.engine.network.onLobby = room => {
            const btn=document.getElementById('btn-start');
            btn.disabled=!!room&&(room.host!==this.engine.network.id||room.players.filter(p=>p.connected).length<2||room.players.some(p=>!p.connected)||room.phase==='playing');
            btn.textContent=room?(room.host===this.engine.network.id?'♥ オンライン対戦開始 ♥':'ホストの開始を待っています'):'♥ START / CPU対戦 ♥';
            document.getElementById('btn-leave-room').hidden=!room;
            const guest=!!room&&room.host!==this.engine.network.id;
            for(const el of [...this.countButtonsEl.querySelectorAll('button'),...this.mapButtonsEl.querySelectorAll('button'),document.getElementById('cpu-on'),document.getElementById('cpu-off')])el.disabled=guest||room?.phase==='playing';
            for(const id of ['btn-create-room','btn-join-room'])document.getElementById(id).disabled=!!room;
            if(room){this.roomInput.value=room.roomCode;this.engine.playerCount=room.count;this.countButtonsEl.querySelectorAll('button').forEach(b=>b.classList.toggle('selected',Number(b.dataset.count)===room.count));this.selectMap(room.mapId,false);this.setCPU(room.fillCPU,false);}

        };
        this.engine.network.onMatchStart = state => {
            this.engine.startOnline(state);
            this.titleScreen.classList.add('hidden');this.modalOverlay.classList.add('hidden');this.hudEl.classList.remove('hidden');
            this.touchControlsEl.classList.toggle('hidden',!this.touchEnabled);
        };
        this.engine.network.onError = message => {this.returnToTitle();this.roomStatus.textContent=message;};
        this.buildCharacterSelect();
        this.buildMapSelect();
        this.bindButtons();
        this.bindKeyboardMouse();
        this.bindTouchControls();
        const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        this.setTouchUI(isTouchDevice);
        void this.hydrateSettings();
    }
    async hydrateSettings() {
        const savedChar = (await loadSetting('ssb_char'));
        if (savedChar && characterRegistry.has(savedChar)) {
            this.selectChar(savedChar);
        }
        const savedQuality = (await loadSetting('ssb_quality'));
        if (savedQuality === 'low' || savedQuality === 'high') {
            this.applyQuality(savedQuality);
        }
    }
    buildCharacterSelect() {
        this.charCardsEl.innerHTML = '';
        const chars = characterRegistry.list();
        for (const def of chars) {
            const card = document.createElement('div');
            card.className = 'char-card';
            card.dataset.charId = def.id;
            const fallbackUrl = createProceduralFallbackSpriteDataUrl(def.sprite.fallbackColor || def.accentColor);
            const img = document.createElement('img');
            img.alt = def.name;
            img.src = def.sprite.path || fallbackUrl;
            img.onerror = () => {
                img.onerror = null;
                img.src = fallbackUrl;
            };
            const nameDiv = document.createElement('div');
            nameDiv.className = 'char-card-name';
            nameDiv.textContent = def.name;
            const roleDiv = document.createElement('div');
            roleDiv.className = 'char-card-role';
            roleDiv.textContent = def.role;
            card.append(img, nameDiv, roleDiv);
            card.addEventListener('click', () => {
                sound.unlock();
                sound.playClick();
                this.selectChar(def.id);
            });
            this.charCardsEl.appendChild(card);
        }
        if (!characterRegistry.has(this.engine.selectedChar) && chars.length > 0) {
            this.engine.selectedChar = chars[0].id;
        }
        this.selectChar(this.engine.selectedChar);
    }
    selectChar(id) {
        this.engine.selectedChar = id;
        void this.engine.network.select(id);
        void saveSetting('ssb_char', id);
        const cards = this.charCardsEl.querySelectorAll('.char-card');
        cards.forEach((el) => {
            el.classList.toggle('selected', el.dataset.charId === id);
        });
        const def = characterRegistry.get(id);
        const fallbackUrl = createProceduralFallbackSpriteDataUrl(def.sprite.fallbackColor || def.accentColor);
        this.charDetailEl.innerHTML = `
      <img id="detail-portrait" class="char-detail-portrait" src="${def.sprite.path || fallbackUrl}" alt="${def.name}">
      <div>
        <div class="char-detail-head">
          <span class="char-detail-name">${def.name}</span>
          <span style="font-size:11px;color:#b4c4e0;">${def.role}</span>
          <span class="char-detail-hp">HP ${def.hp}</span>
        </div>
        <div class="char-detail-skills">
          <div><span class="skill-tag">[通常]</span> ${def.basicAttack.name}: ${def.basicAttack.desc}</div>
          <div><span class="skill-tag">[特殊]</span> ${def.special.name}: ${def.special.desc}</div>
          <div><span class="skill-tag">[必殺]</span> ${def.ultimate.name}: ${def.ultimate.desc}</div>
          <div><span class="skill-tag">[特性]</span> ${def.passive.name}: ${def.passive.desc}</div>
          <div style="grid-column:span 2;"><span class="skill-tag" style="color:#ff9422;">[ACT]</span> ${def.act.name}: ${def.act.desc}</div>
        </div>
      </div>
    `;
        const portrait = document.getElementById('detail-portrait');
        if (portrait) {
            portrait.onerror = () => {
                portrait.onerror = null;
                portrait.src = fallbackUrl;
            };
        }
    }
    buildMapSelect() {
        this.mapButtonsEl.innerHTML = '';
        for (const id of Object.keys(MAPS)) {
            const m = MAPS[id];
            const btn = document.createElement('button');
            btn.className = 'pixel-btn small';
            btn.dataset.mapId = id;
            btn.textContent = m.name;
            btn.addEventListener('click', () => {
                sound.unlock();
                sound.playClick();
                this.selectMap(id);
            });
            this.mapButtonsEl.appendChild(btn);
        }
        this.selectMap(this.engine.selectedMap);
    }
    selectMap(id, sync=true) {
        this.engine.selectMap(id);
        const btns = this.mapButtonsEl.querySelectorAll('button');
        btns.forEach((b) => b.classList.toggle('selected', b.dataset.mapId === id));
        const m = MAPS[id];
        this.mapDescEl.textContent = `${m.subtitle} — ${m.description}`;
        if(sync)this.syncRoomConfig();
    }
    setCPU(enabled,sync=true){this.fillCPU=enabled;for(const [id,on] of [['cpu-on',enabled],['cpu-off',!enabled]]){const b=document.getElementById(id);b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));}document.getElementById('cpu-help').textContent=enabled?'オンライン：空き枠をCPUで補充。ソロは常にCPU対戦。':'オンライン：参加した人だけで対戦（最低2人）。ソロはCPU対戦。';if(sync)this.syncRoomConfig();}
    syncRoomConfig(){void this.engine.network.configure(this.engine.selectedMap,this.engine.playerCount,this.fillCPU);}
    bindButtons() {
        document.getElementById('cpu-on').addEventListener('click',()=>this.setCPU(true));
        document.getElementById('cpu-off').addEventListener('click',()=>this.setCPU(false));
        // Player count buttons
        this.countButtonsEl.querySelectorAll('button').forEach((btn) => {
            btn.addEventListener('click', () => {
                sound.unlock();
                sound.playClick();
                const c = Number(btn.dataset.count) || 10;
                this.engine.playerCount = c;
                this.countButtonsEl.querySelectorAll('button').forEach((b) => b.classList.remove('selected'));
                btn.classList.add('selected');this.syncRoomConfig();
            });
        });
        // Room buttons
        document.getElementById('btn-create-room').addEventListener('click', () => {
            sound.unlock();
            sound.playClick();
            void this.engine.network.createRoom(this.engine.selectedChar, this.engine.selectedMap,this.engine.playerCount,this.fillCPU);
        });
        document.getElementById('btn-join-room').addEventListener('click', () => {
            sound.unlock();
            sound.playClick();
            this.engine.network.joinRoom(this.roomInput.value, this.engine.selectedChar);
        });
        document.getElementById('btn-leave-room').addEventListener('click',()=>{void this.engine.network.disconnect();});
        // Start match CTA
        document.getElementById('btn-start').addEventListener('click', () => {
            sound.unlock();
            sound.playClick();
            this.startMatchUI();
        });
        // Quality & Mute toggles
        const toggleQ = () => {
            sound.unlock();
            sound.playClick();
            this.applyQuality(this.quality === 'high' ? 'low' : 'high');
        };
        document.getElementById('btn-quality-title').addEventListener('click', toggleQ);
        document.getElementById('btn-quality-hud').addEventListener('click', toggleQ);
        const toggleMute = () => {
            sound.unlock();
            const muted = sound.toggleMute();
            document.getElementById('btn-mute-title').textContent = muted ? '音: OFF' : '音: ON';
            document.getElementById('btn-mute-hud').textContent = muted ? '×' : '♪';
        };
        document.getElementById('btn-mute-title').addEventListener('click', toggleMute);
        document.getElementById('btn-mute-hud').addEventListener('click', toggleMute);
        document.getElementById('btn-touch-toggle').addEventListener('click', () => {
            sound.unlock();
            sound.playClick();
            this.setTouchUI(!this.touchEnabled);
        });
        document.getElementById('btn-pause').addEventListener('click', () => {
            sound.unlock();
            sound.playClick();
            this.showPauseModal();
        });
    }
    applyQuality(q) {
        this.quality = q;
        this.engine.arena.setQuality(q);
        void saveSetting('ssb_quality', q);
        document.getElementById('btn-quality-title').textContent = q === 'high' ? '画質: 高' : '画質: 軽量';
        document.getElementById('btn-quality-hud').textContent = q === 'high' ? '高' : '軽';
    }
    setTouchUI(enabled) {
        this.touchEnabled = enabled;
        if (this.engine.screen === 'playing') {
            this.touchControlsEl.classList.toggle('hidden', !enabled);
        }
    }
    startMatchUI() {
        if(this.engine.network.token){void this.engine.network.start(this.engine.screen==='gameover'?this.engine.network.room?.mapId:this.engine.selectedMap,this.engine.screen==='gameover'?this.engine.network.room?.count:this.engine.playerCount,this.engine.selectedChar,this.fillCPU);return;}
        if(this.engine.network.busy)return;
        this.titleScreen.classList.add('hidden');
        this.modalOverlay.classList.add('hidden');
        this.hudEl.classList.remove('hidden');
        this.touchControlsEl.classList.toggle('hidden', !this.touchEnabled);
        this.engine.startMatch();
    }
    returnToTitle() {
        this.engine.online=false;void this.engine.network.disconnect();
        this.engine.screen = 'title';
        this.engine.paused = false;
        this.engine.bulletHell.stop();
        this.hudEl.classList.add('hidden');
        this.touchControlsEl.classList.add('hidden');
        this.modalOverlay.classList.add('hidden');
        this.titleScreen.classList.remove('hidden');
    }
    showPauseModal() {
        this.engine.paused = true;
        this.modalOverlay.classList.remove('hidden');
        this.modalCard.innerHTML = `
      <h2 style="margin:0;color:#ffe600;">${this.engine.online?"メニュー（オンライン対戦は継続）":"一時停止"}</h2>
      <div style="font-size:12px;color:#c8d4ee;line-height:1.6;">
        PC: WASD移動 / 左クリック攻撃 / 右クリック特殊 / Q必殺 / E:ACT / F:MERCY / Space回避
      </div>
      <div class="modal-actions">
        <button id="m-resume" class="pixel-btn primary">バトルに戻る</button>
        <button id="m-restart" class="pixel-btn" ${this.engine.online?"hidden":""}>やり直す</button>
        <button id="m-title" class="pixel-btn">キャラ選択へ</button>
      </div>
    `;
        document.getElementById('m-resume').addEventListener('click', () => {
            sound.playClick();
            this.engine.paused = false;
            this.modalOverlay.classList.add('hidden');
        });
        document.getElementById('m-restart').addEventListener('click', () => {
            sound.playClick();
            if(this.engine.online){this.engine.paused=false;this.modalOverlay.classList.add('hidden');return;}
            this.startMatchUI();
        });
        document.getElementById('m-title').addEventListener('click', () => {
            sound.playClick();
            this.returnToTitle();
        });
    }
    showResults(s) {
        this.touchControlsEl.classList.add('hidden');
        this.modalOverlay.classList.remove('hidden');
        const heading = s.victory ? '★ VICTORY! ★' : `バトル終了 (${s.placement}位 / ${s.totalPlayers}人)`;
        const totalScore = s.kills + s.mercies;
        this.modalCard.innerHTML = `
      <h2 style="margin:0;font-size:24px;color:${s.victory ? '#ffe600' : '#ff5060'};">${heading}</h2>
      <div class="route-badge ${s.routeType}">${s.routeName}</div>
      <div style="font-size:12px;color:#d0dcf2;">${s.routeDesc}</div>
      <div class="stats-grid">
        <div>撃破 (KO) <span class="stat-val">${s.kills}</span></div>
        <div>MERCY脱落 <span class="stat-val" style="color:#2cff60;">${s.mercies}</span></div>
        <div>合計スコア <span class="stat-val">${totalScore} pt</span></div>
        <div>与ダメージ <span class="stat-val">${s.damageDealt}</span></div>
        <div>ACT成功 <span class="stat-val">${s.actsLanded}</span></div>
        <div>回避成功 <span class="stat-val">${s.dodgesSuccess}</span></div>
      </div>
      <div class="modal-actions">
        <button id="r-rematch" class="pixel-btn primary" ${this.engine.online&&this.engine.network.room?.host!==this.engine.network.id?"disabled":""}>${this.engine.online&&this.engine.network.room?.host!==this.engine.network.id?"ホストの再戦を待つ":"♥ もう一度対戦 ♥"}</button>
        <button id="r-title" class="pixel-btn">キャラ選択へ</button>
      </div>
    `;
        document.getElementById('r-rematch').addEventListener('click', () => {
            sound.playClick();
            this.startMatchUI();
        });
        document.getElementById('r-title').addEventListener('click', () => {
            sound.playClick();
            this.returnToTitle();
        });
    }
    bindKeyboardMouse() {
        window.addEventListener('blur',()=>{this.keys.clear();this.mouseDown=false;this.leftTouchId=null;this.rightTouchId=null;this.joyLeftX=this.joyLeftZ=this.joyRightX=this.joyRightZ=0;});
        window.addEventListener('keydown', (e) => {
            if (document.activeElement === this.roomInput)
                return;
            const code = e.code;
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
                e.preventDefault();
            }
            this.keys.add(code);
            if (this.engine.screen !== 'playing')
                return;
            if (code === 'KeyQ')
                this.pendingUlt = true;
            if (code === 'KeyE')
                this.pendingAct = true;
            if (code === 'KeyF')
                this.pendingMercy = true;
            if (code === 'Space')
                this.pendingDodge = true;
            if (code === 'Escape') {
                if (this.engine.paused) {
                    this.engine.paused = false;
                    this.modalOverlay.classList.add('hidden');
                }
                else {
                    this.showPauseModal();
                }
            }
        });
        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.code);
        });
        window.addEventListener('mousemove', (e) => {
            this.mouseX = e.clientX;
            this.mouseY = e.clientY;
        });
        window.addEventListener('mousedown', (e) => {
            if (this.engine.screen !== 'playing' || this.engine.paused)
                return;
            if (e.target?.closest('button, input'))
                return;
            sound.unlock();
            if (e.button === 0)
                this.mouseDown = true;
            if (e.button === 2)
                this.pendingSpecial = true;
        });
        window.addEventListener('mouseup', (e) => {
            if (e.button === 0)
                this.mouseDown = false;
        });
        window.addEventListener('contextmenu', (e) => {
            if (this.engine.screen === 'playing')
                e.preventDefault();
        });
    }
    bindTouchControls() {
        const joyLeft = document.getElementById('joy-left');
        const knobLeft = document.getElementById('knob-left');
        const joyRight = document.getElementById('joy-right');
        const knobRight = document.getElementById('knob-right');
        const updateStick = (zone, knob, touch) => {
            const rect = zone.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const maxR = rect.width * 0.38;
            let dx = touch.clientX - cx;
            let dy = touch.clientY - cy;
            const dist = Math.hypot(dx, dy);
            if (dist > maxR) {
                dx = (dx / dist) * maxR;
                dy = (dy / dist) * maxR;
            }
            knob.style.transform = `translate(${dx}px, ${dy}px)`;
            return [dx / maxR, dy / maxR];
        };
        joyLeft.addEventListener('touchstart', (e) => {
            e.preventDefault();
            sound.unlock();
            const t = e.changedTouches[0];
            this.leftTouchId = t.identifier;
            [this.joyLeftX, this.joyLeftZ] = updateStick(joyLeft, knobLeft, t);
        }, { passive: false });
        joyLeft.addEventListener('touchmove', (e) => {
            e.preventDefault();
            for (const t of Array.from(e.changedTouches)) {
                if (t.identifier === this.leftTouchId) {
                    [this.joyLeftX, this.joyLeftZ] = updateStick(joyLeft, knobLeft, t);
                }
            }
        }, { passive: false });
        const resetLeft = (e) => {
            for (const t of Array.from(e.changedTouches)) {
                if (t.identifier === this.leftTouchId) {
                    this.leftTouchId = null;
                    this.joyLeftX = 0;
                    this.joyLeftZ = 0;
                    knobLeft.style.transform = 'translate(0px, 0px)';
                }
            }
        };
        joyLeft.addEventListener('touchend', resetLeft);
        joyLeft.addEventListener('touchcancel', resetLeft);
        joyRight.addEventListener('touchstart', (e) => {
            e.preventDefault();
            sound.unlock();
            const t = e.changedTouches[0];
            this.rightTouchId = t.identifier;
            this.rightTouchStartTime = performance.now();
            this.rightMoved = false;
            [this.joyRightX, this.joyRightZ] = updateStick(joyRight, knobRight, t);
        }, { passive: false });
        joyRight.addEventListener('touchmove', (e) => {
            e.preventDefault();
            for (const t of Array.from(e.changedTouches)) {
                if (t.identifier === this.rightTouchId) {
                    [this.joyRightX, this.joyRightZ] = updateStick(joyRight, knobRight, t);
                    if (Math.hypot(this.joyRightX, this.joyRightZ) > 0.25)
                        this.rightMoved = true;
                }
            }
        }, { passive: false });
        const resetRight = (e) => {
            for (const t of Array.from(e.changedTouches)) {
                if (t.identifier === this.rightTouchId) {
                    const dur = performance.now() - this.rightTouchStartTime;
                    if (!this.rightMoved && dur < 260) {
                        // Short tap on right stick triggers auto-aim fire!
                        this.pendingAutoAim = true;
                    }
                    this.rightTouchId = null;
                    this.joyRightX = 0;
                    this.joyRightZ = 0;
                    knobRight.style.transform = 'translate(0px, 0px)';
                }
            }
        };
        joyRight.addEventListener('touchend', resetRight);
        joyRight.addEventListener('touchcancel', resetRight);
        const bindTouchBtn = (id, cb) => {
            const el = document.getElementById(id);
            el.addEventListener('touchstart', (e) => {
                e.preventDefault();
                sound.unlock();
                cb();
            }, { passive: false });
            el.addEventListener('mousedown', (e) => {
                e.preventDefault();
                sound.unlock();
                cb();
            });
        };
        bindTouchBtn('tbtn-special', () => { this.pendingSpecial = true; });
        bindTouchBtn('tbtn-ult', () => { this.pendingUlt = true; });
        bindTouchBtn('tbtn-dodge', () => { this.pendingDodge = true; });
        bindTouchBtn('tbtn-act', () => { this.pendingAct = true; });
        bindTouchBtn('tbtn-mercy', () => { this.pendingMercy = true; });
    }
    sampleInput() {
        let moveX = this.joyLeftX;
        let moveZ = this.joyLeftZ;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft'))
            moveX -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight'))
            moveX += 1;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp'))
            moveZ -= 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown'))
            moveZ += 1;
        let aimX = this.joyRightX;
        let aimZ = this.joyRightZ;
        let firing = this.mouseDown || (this.rightTouchId !== null && Math.hypot(this.joyRightX, this.joyRightZ) > 0.25) || this.pendingAutoAim;
        // Hardware Gamepad support
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        const pad = pads && pads[0];
        if (pad) {
            if (Math.abs(pad.axes[0]) > 0.18)
                moveX = pad.axes[0];
            if (Math.abs(pad.axes[1]) > 0.18)
                moveZ = pad.axes[1];
            if (Math.hypot(pad.axes[2] || 0, pad.axes[3] || 0) > 0.22) {
                aimX = pad.axes[2];
                aimZ = pad.axes[3];
                firing = true;
            }
            if (pad.buttons[0]?.pressed)
                this.pendingDodge = true;
            if (pad.buttons[1]?.pressed)
                this.pendingMercy = true;
            if (pad.buttons[2]?.pressed)
                this.pendingAct = true;
            if (pad.buttons[3]?.pressed)
                this.pendingUlt = true;
            if (pad.buttons[5]?.pressed)
                firing = true;
            if (pad.buttons[4]?.pressed)
                this.pendingSpecial = true;
        }
        // Mouse raycast aim when right stick isn't active
        if (Math.hypot(aimX, aimZ) < 0.05 && this.engine.player) {
            const hit = this.engine.arena.screenToGround(this.mouseX, this.mouseY);
            if (hit) {
                aimX = hit.x - this.engine.player.x;
                aimZ = hit.z - this.engine.player.z;
            }
        }
        const res = {
            moveX,
            moveZ,
            aimX,
            aimZ,
            firing,
            specialPressed: this.pendingSpecial,
            ultPressed: this.pendingUlt,
            actPressed: this.pendingAct,
            mercyPressed: this.pendingMercy,
            dodgePressed: this.pendingDodge,
            autoAim: this.pendingAutoAim,
        };
        this.pendingSpecial = false;
        this.pendingUlt = false;
        this.pendingAct = false;
        this.pendingMercy = false;
        this.pendingDodge = false;
        this.pendingAutoAim = false;
        return res;
    }
    updateHUD() {
        if (this.engine.screen !== 'playing' || !this.engine.player)
            return;
        const p = this.engine.player;
        this.hudAlive.textContent = String(this.engine.getAliveCount());
        this.hudKo.textContent = String(p.kills);
        this.hudMercy.textContent = String(p.mercies);
        const mins = Math.floor(this.engine.timeRemaining / 60);
        const secs = Math.floor(this.engine.timeRemaining % 60);
        this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        this.hudTimer.classList.toggle('judgement', this.engine.judgementActive);
        this.eventBanner.classList.toggle('hidden', !this.engine.judgementActive);
        // Gimmick hint
        if (this.engine.gimmickHint) {
            this.gimmickHint.textContent = this.engine.gimmickHint;
            this.gimmickHint.classList.remove('hidden');
        }
        else {
            this.gimmickHint.classList.add('hidden');
        }
        // Soul mode indicator
        const sdef = SOUL_DEFS[p.soulColor];
        this.soulDot.style.background = sdef.hex;
        this.soulText.textContent = p.soulColor === 'red'
            ? sdef.hint
            : `${sdef.hint} (${p.soulTimer.toFixed(1)}s)`;
        // Bars
        const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
        this.barHp.style.width = `${hpPct}%`;
        this.barHp.classList.toggle('low', hpPct < 30);
        this.valHp.textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;
        this.barResolve.style.width = `${Math.max(0, p.resolve)}%`;
        this.valResolve.textContent = `${Math.round(p.resolve)}%`;
        this.barStamina.style.width = `${Math.max(0, p.stamina)}%`;
        this.valStamina.textContent = `${Math.round(p.stamina)}%`;
        // Ammo slots
        const def = characterRegistry.get(p.charId);
        if (this.ammoSlotsEl.children.length !== p.maxAmmo) {
            this.ammoSlotsEl.innerHTML = '';
            for (let i = 0; i < p.maxAmmo; i++) {
                this.ammoSlotsEl.innerHTML += '<div class="ammo-slot"><div class="ammo-fill"></div></div>';
            }
        }
        for (let i = 0; i < p.maxAmmo; i++) {
            const fill = this.ammoSlotsEl.children[i].firstElementChild;
            if (i < p.ammo) {
                fill.style.width = '100%';
            }
            else if (i === p.ammo) {
                fill.style.width = `${Math.min(100, (p.reloadTimer / def.reloadTime) * 100)}%`;
            }
            else {
                fill.style.width = '0%';
            }
        }
        // Ability cooldown overlays
        this.setCdOverlay(this.slotSpecial, this.cdSpecial, p.specialCd);
        this.setCdOverlay(this.slotAct, this.cdAct, p.actCd);
        this.setCdOverlay(this.slotDodge, this.cdDodge, p.dodgeCd);
        const ultReady = p.ultCharge >= 100;
        this.slotUlt.classList.toggle('ready', ultReady);
        this.cdUlt.classList.toggle('hidden', ultReady);
        if (!ultReady)
            this.cdUlt.textContent = `${Math.floor(p.ultCharge)}%`;
        // Highlight MERCY button when any nearby enemy is spareable
        const anyMercy = this.engine.fighters.some((f) => f.alive && !f.isPlayer && f.mercyAvailable && Math.hypot(f.x - p.x, f.z - p.z) <= 10.5);
        this.slotMercy.classList.toggle('mercy-ready', anyMercy);
        // Kill log
        this.killLogEl.innerHTML = this.engine.killLog
            .map((entry) => `<div class="kill-entry ${entry.isMercy ? 'mercy' : ''}">${entry.text}</div>`)
            .join('');
    }
    setCdOverlay(slot, cdEl, cd) {
        const ready = cd <= 0.05;
        slot.classList.toggle('ready', ready);
        cdEl.classList.toggle('hidden', ready);
        if (!ready)
            cdEl.textContent = cd.toFixed(1);
    }
}
