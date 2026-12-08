import { characterRegistry } from './characterRegistry.js';
import { GameEngine } from './game.js';
import { UIController } from './ui.js';
const canvas = document.getElementById('game-canvas');
const engine = new GameEngine(canvas);
const ui = new UIController(engine);
void characterRegistry.loadFromManifest().then(() => {
    ui.buildCharacterSelect();
});
let lastFrame;
const neutralInput = {
    moveX: 0,
    moveZ: 0,
    aimX: 1,
    aimZ: 0,
    firing: false,
    specialPressed: false,
    ultPressed: false,
    actPressed: false,
    mercyPressed: false,
    dodgePressed: false,
    autoAim: false,
};
function syncWindowGameState() {
    const p = engine.player;
    if (!window.game)
        return;
    window.game.state = {
        screen: engine.screen,
        score: p ? p.kills + p.mercies : 0,
        lives: p && p.alive ? 1 : 0,
        koCount: p ? p.kills : 0,
        mercyCount: p ? p.mercies : 0,
        aliveCount: engine.getAliveCount(),
        timeRemaining: Math.round(engine.timeRemaining),
        mapId: engine.selectedMap,
        charId: engine.selectedChar,
        soulColor: p ? p.soulColor : 'red',
        inBulletHell: engine.bulletHell.active,
        judgementActive: engine.judgementActive,
        player: {
            x: p ? Number(p.x.toFixed(2)) : 0,
            z: p ? Number(p.z.toFixed(2)) : 0,
            hp: p ? Math.round(p.hp) : 0,
            maxHp: p ? p.maxHp : 0,
            resolve: p ? Math.round(p.resolve) : 0,
            ultCharge: p ? Math.round(p.ultCharge) : 0,
            alive: p ? p.alive : false,
        },
    };
}
window.game = {
    state: {
        screen: 'title',
        score: 0,
        lives: 1,
        koCount: 0,
        mercyCount: 0,
        aliveCount: 10,
        timeRemaining: 300,
        mapId: 'frostwood',
        charId: 'sans',
        soulColor: 'red',
        inBulletHell: false,
        judgementActive: false,
        player: { x: 0, z: 0, hp: 1000, maxHp: 1000, resolve: 100, ultCharge: 25, alive: true },
    },
    sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
            engine.step(dt, neutralInput);
        }
        ui.updateHUD();
        syncWindowGameState();
    },
    pause() {
        engine.paused = true;
    },
    resume() {
        engine.paused = false;
    },
    startMatch(charId, mapId, playerCount) {
        if (charId)
            engine.selectedChar = charId;
        if (mapId)
            engine.selectedMap = mapId;
        if (playerCount)
            engine.playerCount = playerCount;
        ui.startMatchUI();
        syncWindowGameState();
    },
    triggerBulletHell(soulColor = 'blue') {
        engine.triggerPlayerBulletHell(soulColor, 'パピルス');
        syncWindowGameState();
    },
    triggerJudgement() {
        engine.triggerJudgement();
        syncWindowGameState();
    },
};
function onResize() {
    engine.arena.resize();
}
window.addEventListener('resize', onResize);
function loop(now) {
    requestAnimationFrame(loop);
    const dt = lastFrame === undefined ? 0 : Math.min(Math.max(0, (now - lastFrame) / 1000), 0.05);
    lastFrame = now;
    const input = ui.sampleInput();
    engine.step(dt, input);
    ui.updateHUD();
    syncWindowGameState();
}
requestAnimationFrame(loop);
