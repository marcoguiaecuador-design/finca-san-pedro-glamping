(function(root){
'use strict';
function day(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new Error('Selecciona fechas completas.');
 const t=Date.parse(value+'T00:00:00Z');
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==value)throw new Error('La fecha no es válida.');
 return t/86400000;
}
function today(now=new Date()){
 const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Guayaquil',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const v=t=>p.find(p=>p.type===t).value;return `${v('year')}-${v('month')}-${v('day')}`;
}
function addDays(date,n){return new Date((day(date)+n)*86400000).toISOString().slice(0,10);}
function planId(value){const id=value===undefined?'plan1':value;if(!['plan1','plan2'].includes(id))throw new Error('Selecciona Plan 1 o Plan 2.');return id;}
function rate(unit,plan='plan1'){const id=planId(plan),r=unit.rates?.[id];if(!r)throw new Error('Tarifa de plan no configurada.');return r;}
const dollars=cents=>Math.round(cents/100)*100;
function displayAmounts(q){const d={base:dollars(q.base),extras:dollars(q.extras),service:dollars(q.service),tax:dollars(q.tax)};return {...d,rounding:q.total-d.base-d.extras-d.service-d.tax};}
function paymentSchedule(s,total,current=today()){const lead=day(s.in)-day(current),depositPercent=lead<=7?100:50,deposit=dollars(total*depositPercent/100);return {leadDays:lead,depositPercent,deposit,balance:total-deposit,balanceDueDate:lead>=8&&lead<=14?addDays(s.in,-3):null,balanceNote:lead<=7?'Sin saldo pendiente de alojamiento.':lead<=14?'Saldo 72 horas antes de la llegada.':'Saldo a coordinar con la finca.'};}
function party(s){return {adults:s.adults,children:s.children,babies:s.babies};}
function size(p){return p.adults+p.children+p.babies;}
function validate(s,current=today()){
 planId(s.plan);
 const nights=day(s.out)-day(s.in);
 if(day(s.in)<day(current))throw new Error('La llegada no puede estar en el pasado.');
 if(nights<1||nights>30)throw new Error('Elige una estadía entre 1 y 30 noches.');
 for(const k of ['adults','children','babies'])if(!Number.isInteger(s[k])||s[k]<0||s[k]>20)throw new Error('Las cantidades deben ser enteros entre 0 y 20.');
 if(s.adults<1)throw new Error('Incluye al menos una persona de 13 años o más. Menores acompañados por un adulto responsable.');
 if(size(s)>20)throw new Error('El inventario actual admite hasta 20 personas. Para grupos mayores, solicita otra modalidad.');
 return nights;
}
function overlaps(a,b){return day(a.in)<day(b.out)&&day(b.in)<day(a.out);}
function availability(unit,s,blocks=[],live=false){
 if(unit.status!=='operational')return {code:unit.status,label:unit.status==='maintenance'?'En mantenimiento':'Requiere verificación',selectable:false};
 if(blocks.some(b=>b.unitId===unit.id&&overlaps(s,b)))return {code:'blocked',label:live?'Sin cupo en el calendario':'Bloqueo de ejemplo · demo',selectable:false};
 return {code:'request',label:live?'Disponible para solicitar':'Por consultar · demo',selectable:true};
}
function quoteRoom(unit,p,nights,c,plan='plan1'){
 const chosen=planId(plan),r=rate(unit,chosen);
 for(const k of ['adults','children','babies'])if(!Number.isInteger(p[k])||p[k]<0)throw new Error('Composición de habitación no válida.');
 if(size(p)<1||size(p)>unit.capacity)throw new Error(`Capacidad excedida en ${unit.id}. Bebés también cuentan.`);
 if(p.adults<1)throw new Error('Distribuye al menos una persona de 13+ por habitación; los menores deben estar acompañados.');
 if(!Number.isInteger(nights)||nights<1||nights>30)throw new Error('Número de noches no válido.');
 const adultExtras=Math.max(0,p.adults-c.baseGuests);
 const includedChildren=Math.max(0,c.baseGuests-p.adults);
 const childExtras=Math.max(0,p.children-includedChildren);
 // Catálogo comercial: base y adicionales incluyen IVA y servicio. Nunca se suman otra vez.
 const listedBase=Math.round(r.base*100*nights);
 const listedExtras=Math.round(r.extra*100*(adultExtras+childExtras*0.5)*nights);
 const rawTotal=listedBase+listedExtras,step=c.roundingStep*100;
 if(c.priceBasis!=='inclusive'||!Number.isInteger(step)||step<100)throw new Error('Revisa la configuración de tarifas finales.');
 const total=Math.round(rawTotal/step)*step;
 // Desglose interno del precio final: cualquier ajuste comercial ya queda incluido.
 const factor=1+(c.servicePercent+c.taxPercent)/100;
 const net=Math.round(total/factor),service=Math.round(net*c.servicePercent/100),tax=total-net-service;
 const base=Math.round(net*listedBase/rawTotal),extras=net-base;
 const q={unitId:unit.id,name:unit.name,plan:chosen,planName:c.plans[chosen].name,...party(p),capacity:unit.capacity,nights,listedBase,listedExtras,base,extras,net,service,tax,rawTotal,total,roundingAdjustment:total-rawTotal,adultExtras,childExtras};
 return {...q,display:displayAmounts(q)};
}
function quoteGroup(s,allocations,c,current=today()){
 const nights=validate(s,current);
 if(!Array.isArray(allocations)||!allocations.length||allocations.length>c.units.length)throw new Error('Elige una distribución completa.');
 const seen=new Set(),sum={adults:0,children:0,babies:0};
 const rooms=allocations.map(a=>{
 if(seen.has(a.unitId))throw new Error('Una unidad no puede aparecer dos veces.');seen.add(a.unitId);
 const u=c.units.find(u=>u.id===a.unitId);
 if(!u||u.status!=='operational')throw new Error('La unidad no está operativa.');
 for(const k of Object.keys(sum))sum[k]+=a[k];
 return quoteRoom(u,a,nights,c,s.plan);
 });
 for(const k of Object.keys(sum))if(sum[k]!==s[k])throw new Error('La distribución no coincide con el grupo.');
 const total=rooms.reduce((n,r)=>n+r.total,0),rawTotal=rooms.reduce((n,r)=>n+r.rawTotal,0);
 const totals={base:0,extras:0,net:0,service:0,tax:0};for(const r of rooms)for(const k of Object.keys(totals))totals[k]+=r[k];
 return {...totals,rawTotal,total,roundingAdjustment:total-rawTotal,display:displayAmounts({...totals,total}),nights,rooms,plan:planId(s.plan),planName:c.plans[planId(s.plan)].name,...paymentSchedule(s,total,current),priceVersion:c.priceVersion,corporate:s.adults+s.children+s.babies>=10};
}
// Programación dinámica sobre seis unidades únicas. Nunca repite una habitación.
// Minimiza importe; en empate, usa menos unidades. Cada habitación tiene acompañante 13+.
function suggest(s,c,blocks=[],current=today(),live=false){
 const nights=validate(s,current),target=party(s);
 const key=p=>`${p.adults},${p.children},${p.babies}`;
 let states=new Map([[key({adults:0,children:0,babies:0}),{adults:0,children:0,babies:0,cost:0,rooms:[]}]]);
 for(const u of c.units){
 if(!availability(u,s,blocks,live).selectable)continue;
 const choices=[];
 for(let a=1;a<=Math.min(u.capacity,s.adults);a++)for(let ch=0;ch<=Math.min(u.capacity-a,s.children);ch++)for(let b=0;b<=Math.min(u.capacity-a-ch,s.babies);b++){
 const p={adults:a,children:ch,babies:b};choices.push({...p,unitId:u.id,cost:quoteRoom(u,p,nights,c,s.plan).total});}
 const next=new Map(states);
 for(const prior of states.values())for(const p of choices){
 const n={adults:prior.adults+p.adults,children:prior.children+p.children,babies:prior.babies+p.babies};
 if(n.adults>target.adults||n.children>target.children||n.babies>target.babies)continue;
 const value={...n,cost:prior.cost+p.cost,rooms:[...prior.rooms,{unitId:p.unitId,...party(p)}]},k=key(n),old=next.get(k);
 if(!old||value.cost<old.cost||(value.cost===old.cost&&value.rooms.length<old.rooms.length))next.set(k,value);
 }
 states=next;
 }
 const match=states.get(key(target));
 if(!match)return null;
 return quoteGroup(s,match.rooms,c,current);
}
// Todas las fichas reciben la misma composición de la búsqueda superior.
function roomOptions(s,c,blocks=[],current=today(),live=false){
 const nights=validate(s,current);
 return c.units.map(unit=>({unit,state:availability(unit,s,blocks,live),fits:size(s)<=unit.capacity,quote:size(s)<=unit.capacity?quoteRoom(unit,party(s),nights,c,s.plan):null}));
}
const api={planId,rate,dollars,paymentSchedule,day,today,addDays,party,size,validate,overlaps,availability,quoteRoom,quoteGroup,suggest,roomOptions};
if(typeof module!=='undefined')module.exports=api;else root.FSP_BOOKING=api;
})(typeof window!=='undefined'?window:globalThis);
