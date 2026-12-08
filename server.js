import {handleOnline} from './server/rooms.js';
import {createServer} from 'node:http';
import {createReadStream,statSync} from 'node:fs';
import {resolve,extname,sep,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const port=Number(process.env.PORT)||3035;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.wav':'audio/wav','.txt':'text/plain; charset=utf-8'};
createServer(async (req,res)=>{
 const url=new URL(req.url,"http://localhost");
 if(await handleOnline(req,res,url))return;
 try{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const rel=pathname==='/'?'index.html':pathname.slice(1);
 const file=resolve(root,rel);
 if(!file.startsWith(root+sep)||!(/^(index\.html|(?:assets|characters|dist)\/)/.test(rel))||!statSync(file).isFile()) {res.writeHead(404);res.end('Not found');return;}
 res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});
 if(req.method==='HEAD'){res.end();return;}createReadStream(file).pipe(res);
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,'0.0.0.0',()=>console.log(`SOUL BRAWL: http://localhost:${port}`));
