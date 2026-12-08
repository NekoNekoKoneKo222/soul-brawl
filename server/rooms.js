import { randomBytes } from 'node:crypto';
import { GameEngine } from './game.js';
import { characterRegistry } from '../dist/characterRegistry.js';
import { MAPS } from '../dist/data.js';
import { readFileSync } from 'node:fs';
const root = new URL('../characters/',import.meta.url);
for(const id of JSON.parse(readFileSync(new URL('manifest.json',root))).characters){
  const def=JSON.parse(readFileSync(new URL(`${id}/character.json`,root))); characterRegistry.register(def);
}
const rooms=new Map(), sessions=new Map();
const STEP=1/30, MAX_ROOMS=32;
const actions=['specialPressed','ultPressed','actPressed','mercyPressed','dodgePressed','autoAim'];
const neutral=()=>({moveX:0,moveZ:0,aimX:1,aimZ:0,firing:false});
const num=(v,max=1)=>typeof v==='number'&&Number.isFinite(v)?Math.max(-max,Math.min(max,v)):0;
function member(charId){
 const m={id:randomBytes(5).toString('hex'),token:randomBytes(24).toString('hex'),charId,stream:null,lastSeen:Date.now(),lastInput:0,seq:-1,input:neutral(),edges:{},consume(){const fresh=Date.now()-this.lastInput<350; const i=fresh?{...this.input,...this.edges}:neutral();this.edges={};return i;}}; return m;
}
function lobby(r){return {type:'lobby',roomCode:r.code,host:r.host,mapId:r.mapId,count:r.count,fillCPU:r.fillCPU,phase:r.phase,players:[...r.members.values()].map(m=>({id:m.id,charId:m.charId,connected:!!m.stream}))};}
function send(m,data){if(m.stream&&!m.stream.destroyed&&!m.stream.writableEnded&&m.stream.writableLength<128000)m.stream.write(`data: ${JSON.stringify(data)}\n\n`);}
function broadcastLobby(r){for(const m of r.members.values())send(m,lobby(r));}
const ff=['id','name','charId','human','x','y','z','vx','vz','aimX','aimZ','hp','maxHp','resolve','maxResolve','ammo','maxAmmo','reloadTimer','basicCd','specialCd','actCd','dodgeCd','ultCharge','stamina','alive','spared','kills','mercies','damageDealt','actsLanded','dodgesSuccess','soulColor','soulTimer','invulnTimer','hitFlashTimer','inBush','onIce','inBulletHell','mercyAvailable','animPhase','facingLeft','burrowTimer','eliminatedAt'];
const pf=['id','active','kind','x','y','z','vx','vz','color','angle'];
const bf=['active','soulColor','timeRemaining','px','py','shieldAngle','invuln','bullets','shots','attackerName'];
const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>obj[k]!==undefined).map(k=>[k,typeof obj[k]==='number'?Math.round(obj[k]*1000)/1000:obj[k]]));
function state(r){
 const g=r.game;return {type:'state',matchId:r.matchId,mapId:r.mapId,timeRemaining:g.timeRemaining,elapsed:g.elapsed,judgementActive:g.judgementActive,fighters:g.fighters.map(f=>pick(f,ff)),projectiles:g.projectiles.filter(p=>p.active).map(p=>pick(p,pf)),rings:g.rings,dynamicObstacles:g.dynamicObstacles,killLog:g.killLog,effects:g.effects.splice(0),placements:g.placements||null};
}
function broadcastState(r){const s=state(r);for(const m of r.members.values()){const b=r.game.trials.get(m.id);send(m,{...s,trial:b?pick(b,bf):null});}}
function remove(m){const r=m.room; if(!r)return; if(m.stream)m.stream.end(); sessions.delete(m.token);r.members.delete(m.id);m.room=null;
 if(r.game&&r.phase==='playing'){const f=r.game.fighters.find(f=>f.id===m.id);if(f?.alive)r.game.eliminateFighter(f,'disconnect',false);r.game.humans.delete(m.id);}
 if(!r.members.size){rooms.delete(r.code);return;}if(r.host===m.id)r.host=r.members.keys().next().value;broadcastLobby(r);
}
function configure(r,m,body){if(r.host!==m.id)throw Error('ホストだけが設定できます');if(r.phase==='playing')throw Error('対戦中です');if(MAPS[body.mapId])r.mapId=body.mapId;if([2,4,6,10].includes(body.count))r.count=[2,4,6,10].find(n=>n>=Math.max(r.members.size,body.count))||10;if(typeof body.fillCPU==='boolean')r.fillCPU=body.fillCPU;}
function start(r,m,body){if(r.host!==m.id)throw Error('ホストだけが開始できます');if(r.phase==='playing')throw Error('対戦中です');if([...r.members.values()].filter(p=>p.stream).length<2||[...r.members.values()].some(p=>!p.stream))throw Error('接続中のプレイヤーが2人以上必要です。切断した参加者の再接続を待ってください');
 configure(r,m,body);const total=r.fillCPU?Math.max(r.count,r.members.size):r.members.size;
 for(const p of r.members.values()){p.input=neutral();p.edges={};p.lastInput=0;}
 r.game=new GameEngine();r.game.startMatch(undefined,r.mapId,total,[...r.members.values()]);r.matchId=randomBytes(6).toString('hex');r.phase='playing';broadcastLobby(r);broadcastState(r);
}
function reply(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));}
async function read(req){let n=0, chunks=[];for await(const c of req){n+=c.length;if(n>8192)throw Error('データが大きすぎます');chunks.push(c);}return JSON.parse(Buffer.concat(chunks).toString()||'{}');}
export async function handleOnline(req,res,url){
 if(!url.pathname.startsWith('/api/online/'))return false;
 const action=url.pathname.slice('/api/online/'.length);
 try{
  if(action==='stream'&&req.method==='GET'){
   const m=sessions.get(url.searchParams.get('token'));if(!m){reply(res,403,{error:'ルームの有効期限切れ'});return true;}
   if(m.stream)m.stream.end();m.lastSeen=Date.now();m.stream=res;
   res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});res.flushHeaders();res.write('retry: 1500\n\n');broadcastLobby(m.room);if(m.room.game)broadcastState(m.room);
   res.on('close',()=>{if(m.stream===res){m.stream=null;m.lastSeen=Date.now();m.input=neutral();m.edges={};if(m.room)broadcastLobby(m.room);}});return true;
  }
  if(req.method!=='POST'){reply(res,405,{error:'POST only'});return true;}
  const body=await read(req);let r,m;
  if(action==='create'||action==='join'){
   if(!characterRegistry.has(body.charId))throw Error('キャラクターが無効です');
   if(action==='create'){
    if(rooms.size>=MAX_ROOMS)throw Error('サーバーが混雑しています');let code;do{code=randomBytes(3).toString('hex').toUpperCase();}while(rooms.has(code));r={code,mapId:MAPS[body.mapId]?body.mapId:'frostwood',count:[2,4,6,10].includes(body.count)?body.count:4,fillCPU:body.fillCPU!==false,members:new Map(),phase:'lobby',game:null};rooms.set(code,r);
   }else{r=rooms.get(String(body.roomCode||'').toUpperCase().trim());if(!r)throw Error('ルームが見つかりません');if(r.phase==='playing')throw Error('試合中です。終了後に参加してください');if(r.members.size>=r.count)throw Error('満員です');}
   m=member(body.charId);m.room=r;r.members.set(m.id,m);sessions.set(m.token,m);if(!r.host)r.host=m.id;broadcastLobby(r);reply(res,200,{token:m.token,id:m.id,...lobby(r)});return true;
  }
  m=sessions.get(body.token);if(!m||!m.room){reply(res,403,{error:'ルームの有効期限切れ'});return true;}r=m.room;m.lastSeen=Date.now();
  if(action==='start'){start(r,m,body);}
  else if(action==='configure'){configure(r,m,body);broadcastLobby(r);}
  else if(action==='select'){if(r.phase==='playing')throw Error('対戦中は変更できません');if(characterRegistry.has(body.charId))m.charId=body.charId;broadcastLobby(r);}
  else if(action==='leave'){remove(m);}
  else if(action==='input'){
   if(r.phase==='playing'&&body.matchId===r.matchId&&Number.isSafeInteger(body.seq)&&body.seq>m.seq){m.seq=body.seq;m.lastInput=Date.now();const i=body.input||{};m.input={moveX:num(i.moveX),moveZ:num(i.moveZ),aimX:num(i.aimX,100),aimZ:num(i.aimZ,100),firing:i.firing===true};for(const k of actions)if(i[k]===true)m.edges[k]=true;if(i.autoAim===true)m.edges.firing=true;}
  }else{reply(res,404,{error:'Not found'});return true;}
  reply(res,200,{ok:true});
 }catch(e){if(!res.headersSent)reply(res,400,{error:e.message||'通信エラー'});else res.end();}return true;
}
let tick=0;
setInterval(()=>{tick++;for(const r of rooms.values()){
 for(const m of [...r.members.values()])if(!m.stream&&Date.now()-m.lastSeen>30000)remove(m);
 if(r.phase==='playing'){
  try{r.game.step(STEP,neutral());if(r.game.screen==='gameover'){r.phase='finished';broadcastState(r);broadcastLobby(r);}else if(tick%2===0)broadcastState(r);}catch(e){console.error('match error',e);r.phase='finished';for(const m of r.members.values())send(m,{type:'error',error:'試合処理エラー'});broadcastLobby(r);}
 }
 if(tick%300===0)for(const m of r.members.values())if(m.stream&&!m.stream.destroyed)m.stream.write(': ping\n\n');
}},1000/30).unref();
