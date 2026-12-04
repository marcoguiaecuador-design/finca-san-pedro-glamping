const {test}=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {Store}=require('../backend/store.cjs'),{createServer}=require('../backend/server.cjs');
test('API local: autorización, datos privados, precio manipulado, solicitud y bandeja',async()=>{
 const store=new Store(':memory:',{clock:()=>new Date('2026-12-03T15:00:00Z')}),token='solo-prueba-http-'.repeat(3),app=createServer({store,token,port:0});
 const address=await app.listen(),base=`http://127.0.0.1:${address.port}`;
 const post=(url,body,headers={})=>fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
 try{
 assert.equal((await fetch(base+'/api/admin/inbox')).status,401);
 assert.equal((await fetch(base+'/backend/data/reservas.sqlite')).status,404);
 assert.equal((await fetch(base+'/docs/FUENTES.md')).status,404);
 assert.equal((await fetch(base+'/assets/runtime.js')).status,200);
 assert.equal((await post('/api/quotes',{}, {Origin:'https://otro-origen.invalid'})).status,403);
 const qr=await post('/api/quotes',{search:{in:'2026-12-20',out:'2026-12-21',adults:2,children:1,babies:1},total:1});assert.equal(qr.status,200);const q=await qr.json();assert.equal(q.total,10000);
 const payload={quoteId:q.quoteId,name:'Prueba HTTP',contact:'ejemplo@example.invalid',notes:'Prueba sin correos reales',consent:true,total:1},key=randomUUID();
 const response=await post('/api/requests',payload,{'Idempotency-Key':key});assert.equal(response.status,201);const request=await response.json();assert.equal(request.inventoryBlocked,false);
 const replay=await post('/api/requests',payload,{'Idempotency-Key':key});assert.equal((await replay.json()).id,request.id);
 const inbox=await (await fetch(base+'/api/admin/inbox',{headers:{Authorization:'Bearer '+token}})).json();assert.equal(inbox.requests.length,1);assert.equal(JSON.parse(inbox.requests[0].result).total,10000);assert.equal(inbox.notifications[0].status,'pending');
 assert.equal((await post('/api/admin/hold',{id:request.id,minutes:60,reviewed:true})).status,401);
 const hold=await post('/api/admin/hold',{id:request.id,minutes:60,reviewed:true},{Authorization:'Bearer '+token});assert.equal(hold.status,200);assert.match((await hold.json()).holdExpiresAt,/2026-12-03T16:00/);
 const heldCatalog=await (await fetch(base+'/api/catalog?'+new URLSearchParams({in:'2026-12-20',out:'2026-12-21',adults:2,children:0,babies:0,plan:'plan1'}))).json();assert.ok(heldCatalog.blockedUnitIds.includes(q.rooms[0].unitId));
 const cf=await post('/api/admin/confirm',{id:request.id,reviewed:true},{Authorization:'Bearer '+token});assert.equal(cf.status,200);assert.equal((await cf.json()).status,'confirmed');
 }finally{await new Promise(resolve=>app.server.close(resolve));store.close();}
});
