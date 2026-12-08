// Retro Chiptune BGM (assets/audio/bgm_arena.wav) + Web Audio API SFX synthesizer
class SoundManager {
    constructor() {
        this.ctx = null;
        this.bgmEl = null;
        this.muted = false;
        this.unlocked = false;
    }
    unlock() {
        if (this.unlocked) {
            if (this.ctx && this.ctx.state === 'suspended') {
                void this.ctx.resume();
            }
            if (!this.muted && this.bgmEl && this.bgmEl.paused) {
                this.bgmEl.play().catch(() => { });
            }
            return;
        }
        this.unlocked = true;
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
        }
        catch {
            this.ctx = null;
        }
        try {
            this.bgmEl = new Audio('assets/audio/bgm_arena.wav');
            this.bgmEl.loop = true;
            this.bgmEl.volume = 0.28;
            if (!this.muted) {
                this.bgmEl.play().catch(() => { });
            }
        }
        catch {
            this.bgmEl = null;
        }
    }
    isMuted() {
        return this.muted;
    }
    toggleMute() {
        this.muted = !this.muted;
        if (this.bgmEl) {
            if (this.muted) {
                this.bgmEl.pause();
            }
            else if (this.unlocked) {
                this.bgmEl.play().catch(() => { });
            }
        }
        return this.muted;
    }
    tone(freq, endFreq, duration, type = 'square', gainVal = 0.12, delay = 0) {
        if (this.muted || !this.ctx)
            return;
        if (this.ctx.state === 'suspended') {
            void this.ctx.resume();
        }
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== freq) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.01);
    }
    playClick() {
        this.tone(660, 880, 0.06, 'square', 0.08);
    }
    playShoot(kind) {
        if (kind === 'bone') {
            this.tone(520, 260, 0.08, 'square', 0.08);
        }
        else if (kind === 'spear') {
            this.tone(740, 320, 0.11, 'sawtooth', 0.09);
        }
        else if (kind === 'fire') {
            this.tone(310, 140, 0.12, 'sawtooth', 0.09);
        }
        else if (kind === 'seed') {
            this.tone(860, 620, 0.05, 'triangle', 0.08);
        }
        else {
            this.tone(480, 240, 0.08, 'square', 0.08);
        }
    }
    playHit() {
        this.tone(190, 75, 0.09, 'sawtooth', 0.13);
    }
    playDodge() {
        this.tone(420, 920, 0.1, 'triangle', 0.1);
    }
    playWarp() {
        this.tone(300, 1200, 0.12, 'sine', 0.11);
        this.tone(900, 450, 0.09, 'square', 0.07, 0.06);
    }
    playHeal() {
        this.tone(523, 659, 0.1, 'triangle', 0.1, 0);
        this.tone(659, 784, 0.14, 'triangle', 0.1, 0.09);
    }
    playAct() {
        this.tone(587, 880, 0.09, 'triangle', 0.11, 0);
        this.tone(880, 1174, 0.12, 'triangle', 0.09, 0.08);
    }
    playMercy() {
        this.tone(523, 523, 0.1, 'square', 0.1, 0);
        this.tone(659, 659, 0.1, 'square', 0.1, 0.09);
        this.tone(784, 1046, 0.22, 'square', 0.12, 0.18);
    }
    playUlt() {
        this.tone(180, 880, 0.25, 'sawtooth', 0.14, 0);
        this.tone(440, 1320, 0.28, 'square', 0.11, 0.12);
    }
    playSoulShift() {
        this.tone(440, 660, 0.08, 'square', 0.1, 0);
        this.tone(660, 440, 0.12, 'square', 0.1, 0.07);
    }
    playKO() {
        this.tone(240, 60, 0.25, 'sawtooth', 0.15, 0);
        this.tone(140, 45, 0.28, 'square', 0.12, 0.1);
    }
    playJudgement() {
        this.tone(220, 220, 0.3, 'sawtooth', 0.14, 0);
        this.tone(330, 330, 0.35, 'square', 0.12, 0.2);
        this.tone(440, 880, 0.4, 'triangle', 0.13, 0.42);
    }
    playBhShot() {
        this.tone(980, 1320, 0.045, 'square', 0.07);
    }
    playBhBlock() {
        this.tone(760, 520, 0.06, 'triangle', 0.09);
    }
}
export const sound = new SoundManager();
