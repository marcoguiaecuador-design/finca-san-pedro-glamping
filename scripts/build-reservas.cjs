'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),source=path.join(root,'motor-reservas'),dest=path.join(root,'docs','reservas');
fs.mkdirSync(dest,{recursive:true});
for(const name of ['index.html','estadia.html'])fs.writeFileSync(path.join(dest,name),fs.readFileSync(path.join(source,name),'utf8').replace('Prototipo de reservas · 2026','Reservas directas · 2026'));
fs.mkdirSync(path.join(dest,'assets'),{recursive:true});
for(const item of fs.readdirSync(path.join(source,'assets'))){if(item==='admin.js')continue;fs.copyFileSync(path.join(source,'assets',item),path.join(dest,'assets',item));}
fs.writeFileSync(path.join(dest,'assets','runtime.js'),"window.FSP_RUNTIME={backend:false,delivery:'whatsapp',homeUrl:'../'};\n");
fs.writeFileSync(path.join(dest,'.nojekyll'),'');
console.log('Frontend preparado en docs/reservas; no incluye administración, backend, datos ni credenciales.');
