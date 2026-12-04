'use strict';
const C=window.FSP_CONFIG,B=window.FSP_BOOKING,U=window.FSP_UI,$=id=>document.getElementById(id),live=window.FSP_RUNTIME?.backend===true,manual=window.FSP_RUNTIME?.delivery==='whatsapp';
let search=null,result=null,blocks=[],sequence=0;
const plan=()=>B.planId($('plan').value);
const read=()=>({in:$('arrival').value,out:$('departure').value,adults:Number($('adults').value),children:Number($('children').value),babies:Number($('babies').value),plan:plan()});
$('arrival').min=B.today();$('departure').min=B.addDays(B.today(),1);
if(manual){$('mode-banner').innerHTML='CONSULTA POR WHATSAPP <span>La finca corrobora el cupo antes de confirmar.</span>';$('calendar-note').textContent='La disponibilidad se confirma con la finca por WhatsApp.';}
if(live){$('mode-banner').innerHTML='RESERVAS DIRECTAS <span>Disponibilidad sujeta a corroboración de la finca.</span>';$('calendar-note').textContent='La finca corroborará el cupo antes de confirmar tu reserva.';}
$('arrival').addEventListener('change',()=>{try{$('departure').min=B.addDays($('arrival').value,1);if(!$('departure').value||$('departure').value<=$('arrival').value)$('departure').value=B.addDays($('arrival').value,1);}catch{}});
$('search-form').addEventListener('input',()=>{sequence++;search=null;result=null;blocks=[];$('availability-button').disabled=false;$('availability-button').textContent='Consultar disponibilidad';$('allocation-alert').hidden=true;$('search-summary').textContent='Consulta tus fechas y huéspedes para actualizar.';render();});
$('search-form').addEventListener('submit',query);$('sort').addEventListener('change',render);
async function query(e){e?.preventDefault();const n=++sequence;$('availability-button').disabled=true;$('availability-button').textContent='Consultando…';
 try{const s=read();B.validate(s);search=s;result=null;$('search-error').textContent='';blocks=[];
 if(live){const catalog=await U.api('/api/catalog?'+new URLSearchParams(s));if(n!==sequence)return;C.units=catalog.units;blocks=catalog.blockedUnitIds.map(unitId=>({unitId,in:s.in,out:s.out}));}
 result=B.suggest(s,C,blocks);$('search-summary').textContent=`${U.date(s.in)} – ${U.date(s.out)} · ${B.size(s)} personas · ${C.plans[s.plan].name}`;
 $('allocation-alert').hidden=!!result;$('allocation-alert').textContent='No hay una propuesta completa para estas fechas y este grupo. Cambia fechas o consulta a la finca.';render();
 }catch(error){if(n!==sequence)return;search=null;result=null;$('search-error').textContent=error.message;render();}finally{if(n===sequence){$('availability-button').disabled=false;$('availability-button').textContent='Consultar disponibilidad';}}}
function render(){
 const selectedPlan=search?.plan||plan(),meta=C.plans[selectedPlan];$('plan-description').textContent=meta.description;
 let options=search?B.roomOptions(search,C,blocks,B.today(),live):C.units.map(unit=>({unit,state:{label:'Consulta tus fechas',selectable:false,code:'unknown'},fits:false,quote:null}));
 if(search){const complete=result?.rooms.map(r=>r.unitId)||[];const single=options.some(o=>o.fits&&o.state.selectable);options=options.filter(o=>o.state.selectable&&(single?o.fits:complete.includes(o.unit.id)));}
 if($('sort').value==='price')options.sort((a,b)=>(a.quote?.total??B.rate(a.unit,selectedPlan).base*100)-(b.quote?.total??B.rate(b.unit,selectedPlan).base*100));if($('sort').value==='capacity')options.sort((a,b)=>b.unit.capacity-a.unit.capacity);
 const preferred=new URLSearchParams(location.search).get('alojamiento');if(preferred&&!['price','capacity'].includes($('sort').value))options.sort((a,b)=>Number(b.unit.id===preferred)-Number(a.unit.id===preferred));
 const hasSingle=options.some(o=>o.fits&&o.state.selectable);
 $('count').textContent=search?`${options.length} alojamientos para tu consulta`:'Seis alojamientos · consulta fechas y huéspedes';
 $('units').innerHTML=options.map(({unit:u,state,fits,quote:q})=>{
 const assigned=!hasSingle&&result?.rooms.find(r=>r.unitId===u.id),price=q||assigned||null;
 const link=search&&fits&&state.selectable?U.detailUrl(search,[{unitId:u.id,...B.party(search)}]):null;
 return `<article class="unit" aria-labelledby="title-${u.id}"><div class="unit-image">${link?`<a href="${U.esc(link)}" aria-label="Ver ${U.esc(u.name)}">`:''}<img src="assets/${U.esc(u.image)}" alt="${U.esc(u.name)} · fotografía de la categoría" width="650" height="500" loading="lazy">${link?'</a>':''}<span>${U.esc(u.kind)}</span></div><div class="unit-body"><span class="unit-code">${u.id}</span><h3 id="title-${u.id}">${link?`<a href="${U.esc(link)}">${U.esc(u.name)}</a>`:U.esc(u.name)}</h3><span class="status ${state.code}">${manual&&state.selectable?'Cupo por confirmar':state.label}</span><p>${U.esc(u.description)}</p><div class="facts">Hasta ${u.capacity} personas, incluidos bebés · ${u.area} m²</div><div class="unit-bottom">${price?`<small>${price.nights} noche(s) · ${B.size(q?search:assigned)} personas · ${selectedPlan==='plan1'?'Plan 1':'Plan 2'}</small><strong>${U.money(price.total)}</strong><small>IVA y servicio incluidos</small>`:'<small>Selecciona fechas y huéspedes para conocer tu precio.</small>'}${link?`<a class="button choose-option" href="${U.esc(link)}">Elegir esta habitación</a><a class="text-link" href="${U.esc(link)}">Ver fotos y detalles</a>`:assigned?`<small>Incluida en la propuesta del grupo.</small><a class="button choose-option" href="${U.esc(U.detailUrl(search,result.rooms))}">Elegir propuesta completa</a>`:''}</div></div></article>`;
 }).join('');
 $('selection').innerHTML=!result?'<h3>Tu próxima estadía</h3><p>Consulta fechas, huéspedes y plan. Elige una opción para ver sus fotos, detalles y condiciones de reserva en una página aparte.</p>':`<p>${U.esc(result.planName)}</p>${result.rooms.map(r=>`<div class="room-line"><strong>${U.esc(r.name)}</strong><span>${U.money(r.total)}</span></div>`).join('')}<h3>Total: ${U.money(result.total)}</h3><p>IVA y servicio incluidos.</p>${U.payment(result)}<a class="button" href="${U.esc(U.detailUrl(search,result.rooms))}">${result.rooms.length>1?'Ver propuesta completa':'Ver esta opción'}</a><p class="muted">En la siguiente página podrás solicitar la reserva.</p>`;
}
const previous=new URLSearchParams(location.search);if(previous.has('in')&&previous.has('out')){for(const [key,id]of[['in','arrival'],['out','departure'],['adults','adults'],['children','children'],['babies','babies'],['plan','plan']])if(previous.has(key))$(id).value=previous.get(key);query();}else render();
