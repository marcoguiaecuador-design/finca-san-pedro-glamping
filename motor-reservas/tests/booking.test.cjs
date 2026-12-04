const {test}=require('node:test'),assert=require('node:assert/strict');
const B=require('../assets/booking.js'),C=require('../assets/config.js');
const current='2026-12-03',s={in:'2026-12-20',out:'2026-12-21',adults:2,children:0,babies:0};
const u=id=>C.units.find(u=>u.id===id);
test('fechas civiles, año nuevo y zona de Ecuador',()=>{
 assert.equal(B.validate(s,current),1);assert.equal(B.addDays('2026-12-31',1),'2027-01-01');assert.equal(B.today(new Date('2026-12-04T03:00:00Z')),'2026-12-03');
 for(const bad of [{...s,in:'2026-02-30'},{...s,out:s.in},{...s,in:'2026-12-02'},{...s,adults:0},{...s,children:-1},{...s,babies:.5},{...s,out:'2027-03-01'},{...s,adults:21}])assert.throws(()=>B.validate(bad,current));
});
test('familia: precio final incluido y adicional infantil, sin recargos duplicados',()=>{
 const q=B.suggest({...s,children:1,babies:1},C,[],current);assert.deepEqual(q.rooms.map(r=>r.unitId),['DEL-01']);
 assert.equal(q.rooms[0].listedBase,9000);assert.equal(q.rooms[0].listedExtras,1250);assert.equal(q.total,10000);assert.equal(q.net+q.service+q.tax,q.total);
});
test('adicionales por edad y plazas incluidas; bebés no ocupan plazas tarifarias',()=>{
 assert.equal(B.quoteRoom(u('DEL-01'),{adults:1,children:1,babies:1},1,C).extras,0);
 assert.equal(B.quoteRoom(u('DEL-01'),{adults:1,children:2,babies:1},1,C).listedExtras,1250);
 assert.equal(B.quoteRoom(u('DEL-01'),{adults:3,children:1,babies:1},1,C).listedExtras,3750);
 assert.equal(B.quoteRoom(u('DOMO-01'),{adults:2,children:0,babies:2},1,C).extras,0);
 assert.throws(()=>B.quoteRoom(u('STD-01'),{adults:2,children:0,babies:1},1,C),/Capacidad/);
 assert.throws(()=>B.quoteRoom(u('DEL-01'),{adults:0,children:1,babies:0},1,C));
});
test('seis amigas en habitaciones únicas, no una habitación para seis',()=>{
 const q=B.suggest({...s,adults:6},C,[],current);assert.equal(q.total,21000);assert.equal(q.rooms.length,2);assert.equal(new Set(q.rooms.map(r=>r.unitId)).size,2);assert.equal(q.rooms.reduce((n,r)=>n+r.adults,0),6);
});
test('veinte adultos usan las seis unidades; un bloqueo impide cotizar grupo completo',()=>{
 const party={...s,adults:20};const q=B.suggest(party,C,[],current);assert.equal(q.rooms.length,6);assert.equal(q.total,91000);assert.equal(q.corporate,true);
 assert.equal(B.suggest(party,C,[{unitId:'DOMO-01',in:s.in,out:s.out}],current),null);
});
test('reservas adyacentes permitidas y solapamientos rechazados',()=>{
 assert.equal(B.overlaps(s,{in:s.out,out:'2026-12-22'}),false);
 assert.equal(B.overlaps(s,{in:'2026-12-19',out:'2026-12-21'}),true);
});
test('anticipos en límites de 7/8/14/15 días',()=>{
 for(const [days,percent]of[[7,100],[8,50],[14,50],[15,50]]){
 const start=B.addDays(current,days),q=B.suggest({...s,in:start,out:B.addDays(start,1)},C,[],current);assert.equal(q.depositPercent,percent);
 if(days===8||days===14)assert.match(q.balanceNote,/72 horas/);
 }
});
test('no permite unidades duplicadas ni reparto incompleto o capacidad excedida',()=>{
 const a={unitId:'STD-01',adults:2,children:0,babies:0};assert.throws(()=>B.quoteGroup(s,[a,a],C,current));assert.throws(()=>B.quoteGroup({...s,adults:3},[a],C,current));
 assert.throws(()=>B.quoteGroup({...s,adults:3},[{...a,adults:3}],C,current));
 assert.equal(u('MAS-01').status,'operational');assert.equal(u('DOMO-01').status,'operational');for(const id of ['STD-01','STD-02','JUN-01'])assert.equal(u(id).capacity,2);
});
test('múltiples noches y redondeos: suma exacta del desglose',()=>{
 const q=B.suggest({...s,out:'2026-12-23',children:1,babies:1},C,[],current);assert.equal(q.nights,3);assert.equal(q.total,q.net+q.service+q.tax);assert.equal(q.total,q.rooms.reduce((n,r)=>n+r.total,0));
 assert.equal(B.quoteRoom(u('STD-01'),{adults:2,children:0,babies:0},1,{...C,taxPercent:0}).total,7000);
});
test('todas las fichas cotizan la misma búsqueda: pareja y una persona adicional',()=>{
 const couple=B.roomOptions(s,C,[],current),triple=B.roomOptions({...s,adults:3},C,[],current);
 assert.equal(couple.find(o=>o.unit.id==='DEL-01').quote.total,9000);
 assert.equal(triple.find(o=>o.unit.id==='DEL-01').quote.total,12000);
 assert.equal(triple.find(o=>o.unit.id==='MAS-01').quote.total,17000);
 assert.equal(triple.find(o=>o.unit.id==='DOMO-01').quote.total,21000);
 for(const id of ['STD-01','STD-02','JUN-01'])assert.equal(triple.find(o=>o.unit.id===id).quote,null);
 const blocked=B.roomOptions(s,C,[{unitId:'DEL-01',in:s.in,out:s.out}],current,true).find(o=>o.unit.id==='DEL-01');assert.equal(blocked.state.selectable,false);assert.equal(blocked.quote.total,9000);
});
test('Plan 2 usa base y adicionales propios, con IVA y servicio 5% incluidos',()=>{
 const q=B.suggest({...s,plan:'plan2',children:1,babies:1},C,[],current);
 assert.equal(q.plan,'plan2');assert.equal(q.rooms[0].listedBase,12500);assert.equal(q.rooms[0].listedExtras,2000);assert.equal(q.total,15000);assert.equal(q.deposit,7500);assert.equal(q.balance,7500);
 assert.equal(B.quoteRoom(u('DOMO-01'),{adults:3,children:0,babies:0},1,C,'plan2').total,28000);
 assert.equal(B.quoteRoom(u('MAS-01'),{adults:3,children:0,babies:0},1,C,'plan2').total,23000);
 assert.throws(()=>B.suggest({...s,plan:'inexistente'},C,[],current),/Plan/);
});
test('anticipo redondeado y saldo entero, 100% solo de 0 a 7 días',()=>{
 const family={...s,children:1,babies:1};const q=B.suggest(family,C,[],current);
 assert.equal(q.total,10000);assert.equal(q.deposit,5000);assert.equal(q.balance,5000);assert.equal(q.depositPercent,50);
 for(const [days,percent]of [[0,100],[7,100],[8,50],[14,50],[15,50]]){
 const arrival=B.addDays(current,days),r=B.suggest({...family,in:arrival,out:B.addDays(arrival,1)},C,[],current);
 assert.equal(r.depositPercent,percent);assert.equal(r.deposit+r.balance,r.total);assert.equal(r.total%100,0);assert.equal(r.deposit%100,0);assert.equal(r.balance%100,0);
 assert.equal(r.balanceDueDate,days>=8&&days<=14?B.addDays(arrival,-3):null);
 }
});
test('precios finales y desglose en enteros para ambos planes y varias noches',()=>{
 for(const plan of ['plan1','plan2'])for(const nights of [1,2,3]){
 const q=B.suggest({...s,out:B.addDays(s.in,nights),plan,adults:6},C,[],current);
 assert.equal(q.total%100,0);assert.equal(Object.values(q.display).reduce((a,b)=>a+b,0),q.total);
 for(const r of q.rooms){assert.equal(r.total%100,0);assert.equal(Object.values(r.display).reduce((a,b)=>a+b,0),r.total);}
 }
 const domo=B.quoteRoom(u('DOMO-01'),{adults:2,children:1,babies:0},1,C);assert.equal(domo.total,19000);assert.equal(domo.net+domo.service+domo.tax,domo.total);
});

test('catálogo completo: ambos planes incluyen impuestos y servicio; cierre en decenas',()=>{
 const expected={'DOMO-01':[170,220],'STD-01':[70,110],'STD-02':[70,110],'JUN-01':[120,150],'MAS-01':[140,190],'DEL-01':[90,130]};
 for(const unit of C.units)for(const [i,plan]of ['plan1','plan2'].entries()){
  const q=B.quoteRoom(unit,{adults:2,children:0,babies:0},1,C,plan);
  assert.equal(q.total,expected[unit.id][i]*100,unit.id+' '+plan);assert.equal(q.total%1000,0);assert.equal(q.net+q.service+q.tax,q.total);
 }
 for(const unit of C.units)for(const plan of ['plan1','plan2'])for(const nights of [1,2,7])for(let adults=1;adults<=unit.capacity;adults++){
  const q=B.quoteRoom(unit,{adults,children:0,babies:0},nights,C,plan);
  assert.equal(q.rawTotal,Math.round((B.rate(unit,plan).base+B.rate(unit,plan).extra*Math.max(0,adults-2))*100*nights));
  assert.equal(q.total%1000,0);assert.ok(Math.abs(q.total-q.rawTotal)<=500);assert.equal(q.base+q.extras+q.service+q.tax,q.total);
 }
});
