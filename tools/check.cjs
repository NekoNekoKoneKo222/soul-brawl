const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path');
for(const f of ['server.js',...['dist','server'].flatMap(d=>fs.readdirSync(d).filter(x=>x.endsWith('.js')).map(x=>path.join(d,x)))])cp.execFileSync(process.execPath,['--check',f],{stdio:'inherit'});
console.log('Runtime JavaScript syntax OK. No compilation needed.');
