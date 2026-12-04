const {test}=require('node:test'),assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto'),{mkdtempSync,rmSync}=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Worker}=require('node:worker_threads');
const {Store}=require('../backend/store.cjs');
const clock=()=>new Date('2026-12-03T15:00:00Z'),search={in:'2026-12-20',out:'2026-12-21',adults:2,children:0,babies:0};
const allocation=[{unitId:'STD-01',adults:2,children:0,babies:0}];
function req(q){return {quoteId:q.quoteId,name:'Prueba de integración',contact:'prueba@example.invalid',notes:'Sin envío externo',consent:true};}
test('consulta persistente, idempotencia y aviso atómico, sin bloquear cupo',()=>{
 const dir=mkdtempSync(path.join(os.tmpdir(),'fsp-test-')),file=path.join(dir,'reservas.sqlite');let st=new Store(file,{clock});
 try{const q=st.createQuote(search,allocation),input=req(q),key=randomUUID();const r=st.createRequest(input,key);assert.equal(r.status,'inquiry');assert.equal(st.blocks().length,0);assert.equal(st.createRequest(input,key).id,r.id);assert.throws(()=>st.createRequest({...input,name:'Otro'},key),/CONFLICT/);assert.equal(st.inbox().requests.length,1);assert.equal(st.inbox().notifications[0].count,1);
 st.close();st=new Store(file,{clock});assert.equal(st.inbox().requests[0].id,r.id);
 }finally{st.close();rmSync(dir,{recursive:true,force:true});}
});
test('confirmación exige corroboración y solo uno de dos pedidos logra el mismo cupo',()=>{
 const st=new Store(':memory:',{clock});try{
 const q1=st.createQuote(search,allocation),q2=st.createQuote(search,allocation),r1=st.createRequest(req(q1),randomUUID()),r2=st.createRequest(req(q2),randomUUID());
 assert.throws(()=>st.confirm(r1.id,false),/Corrobora/);st.confirm(r1.id,true);assert.throws(()=>st.confirm(r2.id,true),/CONFLICT/);assert.equal(st.blocks().length,1);assert.equal(st.confirm(r1.id,true).replayed,true);
 st.cancelRequest(r1.id);assert.equal(st.blocks().length,0);st.confirm(r2.id,true);assert.equal(st.blocks().length,1);
 }finally{st.close();}
});
test('grupo: conflicto en una unidad revierte la confirmación completa',()=>{
 const st=new Store(':memory:',{clock});try{
 const group={...search,adults:6},q=st.createQuote(group),r=st.createRequest(req(q),randomUUID());
 st.addBlock({unitId:q.rooms[1].unitId,in:search.in,out:search.out,kind:'external',reference:'Otro canal'});
 assert.throws(()=>st.confirm(r.id,true),/CONFLICT/);assert.equal(st.blocks().length,1);assert.equal(st.inbox().requests[0].status,'inquiry');
 }finally{st.close();}
});
test('Domo Año Nuevo: bloquea 31 dic y libera noche del 1 ene; triggers protegen INSERT y UPDATE',()=>{
 const st=new Store(':memory:',{clock});try{
 const b=st.addBlock({unitId:'DOMO-01',in:'2026-12-31',out:'2027-01-01',kind:'external',reference:'Prueba'});
 assert.throws(()=>st.addBlock({unitId:'DOMO-01',in:'2026-12-31',out:'2027-01-02',kind:'maintenance',reference:'Conflicto'}),/OVERLAP/);
 const adjacent=st.addBlock({unitId:'DOMO-01',in:'2027-01-01',out:'2027-01-02',kind:'external',reference:'Adyacente'});
 assert.throws(()=>st.db.prepare('UPDATE blocks SET arrival=? WHERE id=?').run('2026-12-31',adjacent.id),/OVERLAP/);
 st.cancelBlock(adjacent.id);assert.equal(st.catalog({...search,in:'2027-01-01',out:'2027-01-02'}).blockedUnitIds.length,0);assert.ok(st.catalog({...search,in:'2026-12-31',out:'2027-01-01'}).blockedUnitIds.includes('DOMO-01'));
 st.cancelBlock(b.id);
 }finally{st.close();}
});
test('estado operativo, precios calculados en servidor y cotización vencida',()=>{
 let now=new Date('2026-12-03T15:00:00Z');const st=new Store(':memory:',{clock:()=>now});try{
 const q=st.createQuote(search,allocation);assert.equal(q.total,7000);const input=req(q);now=new Date(now.getTime()+16*60000);assert.throws(()=>st.createRequest(input,randomUUID()),/venció/);
 st.setStatus('STD-01','maintenance');assert.throws(()=>st.createQuote(search,allocation),/operativa/);
 }finally{st.close();}
});
test('dos conexiones concurrentes: solo una crea la noche de la misma unidad',async()=>{
 const dir=mkdtempSync(path.join(os.tmpdir(),'fsp-race-')),file=path.join(dir,'reservas.sqlite'),storePath=path.resolve(__dirname,'../backend/store.cjs');
 const init=new Store(file,{clock});init.close();
 const run=()=>new Promise((resolve,reject)=>{const w=new Worker(`const {parentPort,workerData}=require('node:worker_threads');const {Store}=require(workerData.module);let st;try{st=new Store(workerData.file,{clock:()=>new Date('2026-12-03T15:00:00Z')});st.addBlock({unitId:'STD-01',in:'2026-12-20',out:'2026-12-21',kind:'external',reference:'race'});parentPort.postMessage('ok');}catch(e){parentPort.postMessage(e.message.includes('OVERLAP')?'conflict':e.message);}finally{st?.close();}`,{eval:true,workerData:{module:storePath,file}});w.on('message',resolve);w.on('error',reject);});
 try{const results=await Promise.all([run(),run()]);assert.deepEqual(results.sort(),['conflict','ok']);const check=new Store(file,{clock});assert.equal(check.blocks().length,1);check.close();}finally{rmSync(dir,{recursive:true,force:true});}
});
test('backup consistente y restauración de disponibilidad',async()=>{
 const {makeBackup}=require('../backend/backup.cjs'),dir=mkdtempSync(path.join(os.tmpdir(),'fsp-backup-')),source=path.join(dir,'source.sqlite'),destination=path.join(dir,'backup.sqlite');
 const st=new Store(source,{clock});try{
 st.addBlock({unitId:'DOMO-01',in:'2026-12-31',out:'2027-01-01',kind:'external',reference:'Backup test'});
 await makeBackup(source,destination);const restore=new Store(destination,{clock});try{assert.equal(restore.blocks().length,1);assert.equal(restore.blocks()[0].unitId,'DOMO-01');}finally{restore.close();}
 }finally{st.close();rmSync(dir,{recursive:true,force:true});}
});
test('el servidor conserva Plan 2, anticipo 50%, saldo y revisión de tarifa',()=>{
 const st=new Store(':memory:',{clock});try{
 const q=st.createQuote({...search,plan:'plan2'},allocation);assert.equal(q.plan,'plan2');assert.equal(q.total,11000);assert.equal(q.deposit,5500);assert.equal(q.balance,5500);
 const r=st.createRequest(req(q),randomUUID());assert.equal(JSON.parse(st.inbox().requests[0].result).plan,'plan2');st.confirm(r.id,true);assert.equal(st.blocks().length,1);
 }finally{st.close();}
});

test('retención para pago bloquea cupo, permite renovar y se libera al vencer',()=>{
 let now=new Date('2026-12-03T15:00:00Z');const st=new Store(':memory:',{clock:()=>now});try{
 const q=st.createQuote(search,allocation),r=st.createRequest(req(q),randomUUID());assert.throws(()=>st.holdRequest(r.id,60,false),/Revisa/);
 const h=st.holdRequest(r.id,60,true);assert.equal(h.holdExpiresAt,'2026-12-03T16:00:00.000Z');assert.equal(st.blocks().length,1);assert.throws(()=>st.createQuote(search,allocation),/CONFLICT/);
 assert.throws(()=>st.addBlock({unitId:'STD-01',in:search.in,out:search.out,kind:'external',reference:'Conflicto durante pago'}),/OVERLAP/);
 now=new Date('2026-12-03T15:30:00Z');st.holdRequest(r.id,60,true);assert.equal(st.blocks().length,1);
 now=new Date('2026-12-03T16:01:00Z');assert.equal(st.blocks().length,1);
 now=new Date('2026-12-03T16:31:00Z');assert.equal(st.blocks().length,0);assert.equal(st.inbox().requests[0].hold_expires_at,null);assert.equal(st.inbox().requests[0].status,'inquiry');assert.ok(st.createQuote(search,allocation));
 }finally{st.close();}
});
test('confirmar retención la convierte en reserva permanente; cancelar libera todo',()=>{
 let now=new Date('2026-12-03T15:00:00Z');const st=new Store(':memory:',{clock:()=>now});try{
 const q=st.createQuote(search,allocation),r=st.createRequest(req(q),randomUUID());st.holdRequest(r.id,60,true);st.confirm(r.id,true);assert.equal(st.blocks().length,1);assert.equal(st.inbox().requests[0].hold_expires_at,null);
 now=new Date('2026-12-03T18:00:00Z');assert.equal(st.blocks().length,1);st.cancelRequest(r.id);assert.equal(st.blocks().length,0);
 }finally{st.close();}
});
test('retención de grupo es atómica y no bloquea parcialmente si hay conflicto',()=>{
 const st=new Store(':memory:',{clock});try{
 const q=st.createQuote({...search,adults:6}),r=st.createRequest(req(q),randomUUID());
 st.addBlock({unitId:q.rooms[1].unitId,in:search.in,out:search.out,kind:'external',reference:'Reservada antes de retener'});
 assert.throws(()=>st.holdRequest(r.id,60,true),/CONFLICT/);assert.equal(st.blocks().length,1);assert.equal(st.db.prepare('SELECT count(*) AS n FROM request_holds').get().n,0);
 }finally{st.close();}
});
