const actions=['specialPressed','ultPressed','actPressed','mercyPressed','dodgePressed','autoAim'];
export class NetworkClient {
 constructor(){this.connected=false;this.roomCode='';this.token=null;this.room=null;this.stream=null;this.seq=0;this.pending={};this.statusText='CPU対戦 / オンラインルームを作成・参加';this.matchId=null;this.timer=0;this.busy=false;}
 setStatusListener(cb){this.onStatus=cb;}
 setStatus(t){this.statusText=t;this.onStatus?.(t);}
 async api(action,body={}){const response=await fetch(`api/online/${action}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,token:this.token}),cache:'no-store'});const data=await response.json();if(!response.ok)throw Error(data.error||'通信エラー');return data;}
 async connect(action,body){if(this.busy)return;this.busy=true;try{await this.disconnect();this.setStatus('接続中…');const data=await this.api(action,body);this.token=data.token;this.id=data.id;this.roomCode=data.roomCode;this.room=data;this.onLobby?.(data);const stream=new EventSource(`api/online/stream?token=${encodeURIComponent(this.token)}`);this.stream=stream;
 stream.onopen=()=>{if(this.stream!==stream)return;this.connected=true;this.updateStatus();};
 stream.onmessage=e=>{if(this.stream!==stream)return;try{const m=JSON.parse(e.data);if(m.type==='lobby'){this.room=m;this.updateStatus();this.onLobby?.(m);}else if(m.type==='state'&&m.fighters.some(f=>f.id===this.id)){if(this.matchId!==m.matchId){this.matchId=m.matchId;this.pending={};this.timer=0;this.onMatchStart?.(m);}this.onState?.(m);}else if(m.type==='error'){this.setStatus(m.error);this.onError?.(m.error);}}catch(e){console.error(e);}};
 stream.onerror=()=>{if(this.stream!==stream)return;this.connected=false;this.setStatus('通信切断：再接続中（対戦は継続）');};
 return data.roomCode;}catch(e){this.setStatus(e.message);return null;}finally{this.busy=false;}}
 updateStatus(){if(!this.room)return;const r=this.room;this.setStatus(`ROOM ${r.roomCode} ｜ ${r.players.length}/${r.count}人参加 ｜ CPU ${r.fillCPU?"補充あり":"なし"} ｜ ${r.host===this.id?'ホスト':'ゲスト'} ｜ ${r.phase==='playing'?'対戦中':r.phase==='finished'?'終了・再戦可能':'開始待ち'}`);}
 createRoom(charId,mapId,count,fillCPU){return this.connect('create',{charId,mapId,count,fillCPU});}
 joinRoom(code,charId){return this.connect('join',{roomCode:code.trim().toUpperCase(),charId});}
 async start(mapId,count,charId,fillCPU){try{await this.api('select',{charId});await this.api('start',{mapId,count,fillCPU});}catch(e){this.setStatus(e.message);}}
 async configure(mapId,count,fillCPU){if(!this.token||this.room?.host!==this.id||this.room.phase==='playing')return;try{await this.api('configure',{mapId,count,fillCPU});}catch(e){this.setStatus(e.message);}}
 async select(charId){if(!this.token||this.room?.phase==='playing')return;try{await this.api('select',{charId});}catch(e){this.setStatus(e.message);}}
 tick(dt,input){if(!this.token||!this.matchId)return;for(const k of actions)if(input[k])this.pending[k]=true;if(input.autoAim)this.pending.firing=true;this.timer+=dt;if(this.timer<.05||this.inflight||!this.connected)return;this.timer=0;const token=this.token;const payload={...input,...this.pending};this.pending={};this.inflight=true;this.api('input',{matchId:this.matchId,seq:++this.seq,input:payload}).catch(e=>{if(this.token===token)this.setStatus(e.message);}).finally(()=>{this.inflight=false;});}
 sendPlayerState(){} // Offline simulation never sends position or HP.
 async disconnect(){const token=this.token;this.stream?.close();this.stream=null;this.connected=false;this.token=null;this.roomCode='';this.room=null;this.matchId=null;this.pending={};this.onLobby?.(null);if(token){try{await fetch('api/online/leave',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),keepalive:true});}catch{}}this.setStatus('CPU対戦 / オンラインルームを作成・参加');}
}
