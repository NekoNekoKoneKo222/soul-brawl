import assert from 'node:assert/strict';
import {GameEngine} from '../server/game.js';
const g=new GameEngine();
let control={moveX:0,moveZ:0,aimX:1,aimZ:0,firing:false};
const still={moveX:0,moveZ:0,aimX:-1,aimZ:0,firing:false};
g.startMatch(undefined,'goldenhall',2,[{id:'a',charId:'toriel',consume:()=>control},{id:'b',charId:'papyrus',consume:()=>still}]);
const [a,b]=g.fighters;Object.assign(a,{x:-3,z:0,invulnTimer:0});Object.assign(b,{x:3,z:0,invulnTimer:0});
const hp=b.hp;control.firing=true;for(let i=0;i<60;i++)g.step(1/30,still);assert(b.hp<hp,'server hit decreases HP');assert(a.damageDealt>0);control.firing=false;
// Server owns the bullet trial and applies its outcome; no client position/HP input.
g.startTrial(b,'blue','a','Toriel',200);assert(b.inBulletHell);for(let i=0;i<125;i++)g.step(1/30,still);assert(!b.inBulletHell);g.damageFighter(b,b.hp+1,'a',true);g.step(1/30,still);assert.deepEqual(g.placements,['a','b']);console.log('PASS: server hit, bullet trial, KO, ranking');
// Full 10-fighter CPU load, accelerated five-minute match.
const h=new GameEngine();h.startMatch(undefined,'frostwood',10,[{id:'c',charId:'sans',consume:()=>still},{id:'d',charId:'undyne',consume:()=>still}]);for(let i=0;i<9001&&h.screen==='playing';i++)h.step(1/30,still);assert.equal(h.placements.length,10);console.log('PASS: ten-fighter simulation completes');
