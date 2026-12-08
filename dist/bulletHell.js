import { SOUL_DEFS } from './data.js';
import { sound } from './audio.js';
export class BulletHellMinigame {
    constructor() {
        this.active = false;
        this.soulColor = 'red';
        this.attackerId = '';
        this.timeRemaining = 0;
        this.duration = 4.0;
        this.px = 140;
        this.py = 110;
        this.pvy = 0;
        this.purpleRow = 1; // 0, 1, 2
        this.purpleSwitchCd = 0;
        this.shieldAngle = -Math.PI / 2;
        this.shotCd = 0;
        this.invuln = 0;
        this.spawnTimer = 0;
        this.hitsTaken = 0;
        this.damagePerHit = 160;
        this.bullets = [];
        this.shots = [];
        this.W = 280;
        this.H = 220;
        this.purpleLines = [60, 110, 160];
        this.canvas = document.getElementById('bh-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.overlayEl = document.getElementById('bullet-hell-overlay');
        this.titleEl = document.getElementById('bh-title');
        this.timerEl = document.getElementById('bh-timer');
        this.hintEl = document.getElementById('bh-hint');
    }
    start(soulColor, attackerId, attackerName, damagePerHit, onComplete) {
        this.active = true;
        this.soulColor = soulColor;
        this.attackerId = attackerId;
        this.duration = 4.0;
        this.timeRemaining = this.duration;
        this.damagePerHit = damagePerHit;
        this.hitsTaken = 0;
        this.invuln = 0.4;
        this.spawnTimer = 0.15;
        this.bullets = [];
        this.shots = [];
        this.onComplete = onComplete;
        this.px = this.W / 2;
        this.py = soulColor === 'blue' ? this.H - 22 : soulColor === 'purple' ? this.purpleLines[1] : this.H / 2;
        this.pvy = 0;
        this.purpleRow = 1;
        this.purpleSwitchCd = 0;
        this.shieldAngle = -Math.PI / 2;
        this.shotCd = 0;
        const sdef = SOUL_DEFS[soulColor];
        this.titleEl.textContent = `${attackerName}の必殺弾幕！(${sdef.name})`;
        this.hintEl.textContent = sdef.bhHint;
        this.overlayEl.classList.remove('hidden');
        sound.playSoulShift();
    }
    stop() {
        this.active = false;
        this.overlayEl.classList.add('hidden');
    }
    update(dt, input) {
        if (!this.active)
            return;
        this.timeRemaining -= dt;
        this.timerEl.textContent = `${Math.max(0, this.timeRemaining).toFixed(1)}s`;
        if (this.invuln > 0)
            this.invuln -= dt;
        if (this.purpleSwitchCd > 0)
            this.purpleSwitchCd -= dt;
        if (this.shotCd > 0)
            this.shotCd -= dt;
        const prevX = this.px;
        const prevY = this.py;
        const moveSpeed = 148;
        // Soul-color specific controls
        if (this.soulColor === 'blue') {
            this.px += input.moveX * moveSpeed * dt;
            // Gravity & jump
            const grounded = this.py >= this.H - 18;
            if (grounded && (input.moveZ < -0.35 || input.dodgePressed)) {
                this.pvy = -250;
                sound.playDodge();
            }
            this.pvy += 640 * dt;
            this.py += this.pvy * dt;
            if (this.py >= this.H - 18) {
                this.py = this.H - 18;
                this.pvy = 0;
            }
        }
        else if (this.soulColor === 'green') {
            // Stationary center, rotate shield toward move/aim
            this.px = this.W / 2;
            this.py = this.H / 2;
            if (Math.hypot(input.moveX, input.moveZ) > 0.2) {
                // Snap shield to 4 cardinal directions for crisp blocking
                if (Math.abs(input.moveX) > Math.abs(input.moveZ)) {
                    this.shieldAngle = input.moveX > 0 ? 0 : Math.PI;
                }
                else {
                    this.shieldAngle = input.moveZ > 0 ? Math.PI / 2 : -Math.PI / 2;
                }
            }
        }
        else if (this.soulColor === 'purple') {
            this.px += input.moveX * moveSpeed * dt;
            if (this.purpleSwitchCd <= 0) {
                if (input.moveZ < -0.45 && this.purpleRow > 0) {
                    this.purpleRow--;
                    this.purpleSwitchCd = 0.16;
                }
                else if (input.moveZ > 0.45 && this.purpleRow < 2) {
                    this.purpleRow++;
                    this.purpleSwitchCd = 0.16;
                }
            }
            this.py += (this.purpleLines[this.purpleRow] - this.py) * Math.min(1, dt * 22);
        }
        else {
            // Red, Yellow, Cyan, Orange: free 2D movement
            this.px += input.moveX * moveSpeed * dt;
            this.py += input.moveZ * moveSpeed * dt;
            if (this.soulColor === 'yellow' && this.shotCd <= 0) {
                if (input.firing || input.dodgePressed || true) {
                    // Auto-fire upward yellow bolts so touch & PC feel snappy
                    this.shots.push({ x: this.px, y: this.py - 10, vy: -290 });
                    this.shotCd = 0.24;
                    sound.playBhShot();
                }
            }
        }
        this.px = Math.max(14, Math.min(this.W - 14, this.px));
        this.py = Math.max(14, Math.min(this.H - 14, this.py));
        const isMoving = Math.hypot(this.px - prevX, this.py - prevY) > 0.35;
        // Spawn themed bullets
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            this.spawnWave();
        }
        // Update yellow shots
        for (let i = this.shots.length - 1; i >= 0; i--) {
            const s = this.shots[i];
            s.y += s.vy * dt;
            if (s.y < -10) {
                this.shots.splice(i, 1);
            }
        }
        // Update bullets & collisions
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const b = this.bullets[i];
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            // Yellow shots destroy destructible bullets
            if (b.destructible) {
                let destroyed = false;
                for (let j = this.shots.length - 1; j >= 0; j--) {
                    const s = this.shots[j];
                    if (Math.hypot(s.x - b.x, s.y - b.y) < b.r + 7) {
                        this.shots.splice(j, 1);
                        this.bullets.splice(i, 1);
                        sound.playBhBlock();
                        destroyed = true;
                        break;
                    }
                }
                if (destroyed)
                    continue;
            }
            // Green shield blocks approaching spears
            if (this.soulColor === 'green') {
                const dx = b.x - this.px;
                const dy = b.y - this.py;
                const dist = Math.hypot(dx, dy);
                if (dist < 28 && dist > 12) {
                    const ang = Math.atan2(dy, dx);
                    let diff = Math.abs(ang - this.shieldAngle);
                    if (diff > Math.PI)
                        diff = Math.PI * 2 - diff;
                    if (diff < 0.85) {
                        this.bullets.splice(i, 1);
                        sound.playBhBlock();
                        continue;
                    }
                }
            }
            // Hit check with heart soul
            const hitDist = Math.hypot(b.x - this.px, b.y - this.py);
            if (hitDist < b.r + 6) {
                const cyanSafe = b.kind === 'cyanBar' && !isMoving;
                const orangeSafe = b.kind === 'orangeBar' && isMoving;
                if (!cyanSafe && !orangeSafe && this.invuln <= 0) {
                    this.hitsTaken++;
                    this.invuln = 0.55;
                    sound.playHit();
                    if (b.kind !== 'cyanBar' && b.kind !== 'orangeBar') {
                        this.bullets.splice(i, 1);
                        continue;
                    }
                }
            }
            if (b.x < -40 || b.x > this.W + 40 || b.y < -40 || b.y > this.H + 40) {
                this.bullets.splice(i, 1);
            }
        }
        this.render();
        if (this.timeRemaining <= 0) {
            this.active = false;
            this.overlayEl.classList.add('hidden');
            this.onComplete?.({
                damageTaken: this.hitsTaken * this.damagePerHit,
                hitsTaken: this.hitsTaken,
                perfect: this.hitsTaken === 0,
                attackerId: this.attackerId,
            });
        }
    }
    spawnWave() {
        if (this.soulColor === 'blue') {
            // Ground-skimming bones to jump over
            const fromLeft = Math.random() < 0.5;
            this.bullets.push({
                x: fromLeft ? -10 : this.W + 10,
                y: this.H - 18,
                vx: fromLeft ? 135 : -135,
                vy: 0,
                r: 10,
                kind: 'bone',
                color: '#ffffff',
                destructible: false,
                angle: 0,
            });
            this.spawnTimer = 0.68;
        }
        else if (this.soulColor === 'green') {
            // Spears flying from 4 cardinal sides toward center
            const dir = Math.floor(Math.random() * 4);
            const speed = 115;
            const sx = dir === 0 ? this.W + 10 : dir === 2 ? -10 : this.W / 2;
            const sy = dir === 1 ? this.H + 10 : dir === 3 ? -10 : this.H / 2;
            const vx = dir === 0 ? -speed : dir === 2 ? speed : 0;
            const vy = dir === 1 ? -speed : dir === 3 ? speed : 0;
            this.bullets.push({
                x: sx,
                y: sy,
                vx,
                vy,
                r: 7,
                kind: 'spear',
                color: '#38e8ff',
                destructible: false,
                angle: Math.atan2(vy, vx),
            });
            this.spawnTimer = 0.52;
        }
        else if (this.soulColor === 'yellow') {
            // Falling destructible petal orbs
            const x = 24 + Math.random() * (this.W - 48);
            this.bullets.push({
                x,
                y: -10,
                vx: (Math.random() - 0.5) * 40,
                vy: 95 + Math.random() * 35,
                r: 9,
                kind: 'petal',
                color: '#ffe600',
                destructible: true,
                angle: 0,
            });
            this.spawnTimer = 0.34;
        }
        else if (this.soulColor === 'purple') {
            // Horizontal darts along the 3 rails
            const row = Math.floor(Math.random() * 3);
            const fromLeft = Math.random() < 0.5;
            this.bullets.push({
                x: fromLeft ? -10 : this.W + 10,
                y: this.purpleLines[row],
                vx: fromLeft ? 145 : -145,
                vy: 0,
                r: 8,
                kind: 'petal',
                color: '#e594ff',
                destructible: false,
                angle: 0,
            });
            this.spawnTimer = 0.42;
        }
        else if (this.soulColor === 'cyan') {
            // Sweeping cyan wave (stand still to avoid) + small white pellets
            const fromLeft = Math.random() < 0.5;
            this.bullets.push({
                x: fromLeft ? -12 : this.W + 12,
                y: this.H / 2,
                vx: fromLeft ? 130 : -130,
                vy: 0,
                r: 18,
                kind: 'cyanBar',
                color: '#38e8ff',
                destructible: false,
                angle: 0,
            });
            this.spawnTimer = 0.85;
        }
        else if (this.soulColor === 'orange') {
            // Sweeping orange fire wave (keep moving to avoid)
            const fromLeft = Math.random() < 0.5;
            this.bullets.push({
                x: fromLeft ? -12 : this.W + 12,
                y: this.H / 2,
                vx: fromLeft ? 130 : -130,
                vy: 0,
                r: 18,
                kind: 'orangeBar',
                color: '#ff9422',
                destructible: false,
                angle: 0,
            });
            this.spawnTimer = 0.82;
        }
        else {
            // Red: mixed radial pellets
            const angle = Math.random() * Math.PI * 2;
            const sx = this.W / 2 + Math.cos(angle) * 150;
            const sy = this.H / 2 + Math.sin(angle) * 130;
            const dx = this.px - sx;
            const dy = this.py - sy;
            const len = Math.max(1, Math.hypot(dx, dy));
            this.bullets.push({
                x: sx,
                y: sy,
                vx: (dx / len) * 110,
                vy: (dy / len) * 110,
                r: 7,
                kind: 'fire',
                color: '#ffffff',
                destructible: false,
                angle: 0,
            });
            this.spawnTimer = 0.34;
        }
    }
    render() {
        const ctx = this.ctx;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, this.W, this.H);
        // Purple soul rails
        if (this.soulColor === 'purple') {
            ctx.strokeStyle = '#9b30c8';
            ctx.lineWidth = 2;
            for (const y of this.purpleLines) {
                ctx.beginPath();
                ctx.moveTo(8, y);
                ctx.lineTo(this.W - 8, y);
                ctx.stroke();
            }
        }
        // Green soul shield arc
        if (this.soulColor === 'green') {
            ctx.strokeStyle = '#38e8ff';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(this.px, this.py, 22, this.shieldAngle - 0.72, this.shieldAngle + 0.72);
            ctx.stroke();
        }
        // Yellow player shots
        ctx.fillStyle = '#ffe600';
        for (const s of this.shots) {
            ctx.fillRect(s.x - 2, s.y - 6, 4, 10);
        }
        // Enemy bullets
        for (const b of this.bullets) {
            ctx.fillStyle = b.color;
            if (b.kind === 'cyanBar' || b.kind === 'orangeBar') {
                ctx.globalAlpha = 0.8;
                ctx.fillRect(b.x - 7, 6, 14, this.H - 12);
                ctx.globalAlpha = 1;
            }
            else if (b.kind === 'bone') {
                ctx.fillRect(b.x - 4, b.y - 16, 8, 32);
                ctx.fillRect(b.x - 7, b.y - 18, 14, 5);
                ctx.fillRect(b.x - 7, b.y + 13, 14, 5);
            }
            else if (b.kind === 'spear') {
                ctx.save();
                ctx.translate(b.x, b.y);
                ctx.rotate(b.angle);
                ctx.fillRect(-10, -2, 20, 4);
                ctx.beginPath();
                ctx.moveTo(13, 0);
                ctx.lineTo(6, -5);
                ctx.lineTo(6, 5);
                ctx.fill();
                ctx.restore();
            }
            else {
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        // Draw pixel Heart Soul
        if (this.invuln <= 0 || Math.floor(this.invuln * 20) % 2 === 0) {
            this.drawHeart(ctx, this.px, this.py, SOUL_DEFS[this.soulColor].hex);
        }
    }
    drawHeart(ctx, cx, cy, color) {
        const px = 2;
        const grid = [
            '01100110',
            '11111111',
            '11111111',
            '11111111',
            '01111110',
            '00111100',
            '00011000',
        ];
        ctx.fillStyle = color;
        const ox = Math.round(cx - 4 * px);
        const oy = Math.round(cy - 3.5 * px);
        for (let r = 0; r < grid.length; r++) {
            for (let c = 0; c < grid[r].length; c++) {
                if (grid[r][c] === '1') {
                    ctx.fillRect(ox + c * px, oy + r * px, px, px);
                }
            }
        }
    }
}
