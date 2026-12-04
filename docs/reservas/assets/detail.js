'use strict';
const C=window.FSP_CONFIG,B=window.FSP_BOOKING,U=window.FSP_UI,$=id=>document.getElementById(id),live=window.FSP_RUNTIME?.backend===true;
let search=null,result=null,rooms=[];
const form=U.initRequest(()=>({search,result}));
const gallery={
 'DOMO-01':[['domo-interior.webp','Interior del Domo'],['domo-exterior.webp','Domo y su entorno'],['domo-noche.webp','Domo al anochecer'],['domo-cama-detalle.webp','Detalle de la cama del Domo · decoración bajo coordinación']],
 'STD-01':[['estandar.webp','Habitación Estándar · foto de categoría'],['estandar-1-ventana.webp','Estándar 1 · ventana y mobiliario']],
 'STD-02':[['estandar.webp','Habitación Estándar · foto de categoría'],['estandar-2-otra-vista.webp','Estándar 2 · otra vista del dormitorio']],
 'JUN-01':[['junior-suite.webp','Junior Suite'],['junior-jacuzzi.webp','Jacuzzi de Junior Suite']],
 'MAS-01':[['master-suite.webp','Master Suite']],
 'DEL-01':[['deluxe-vista-completa.webp','Superior Deluxe · vista completa del dormitorio']]
};
$('reserve-selected').addEventListener('click',()=>{if(result)form.open();});
$('detail-plan').addEventListener('change',()=>{if(search)location.href=U.detailUrl({...search,plan:$('detail-plan').value},rooms);});
async function load(){
 try{
 const p=new URLSearchParams(location.search);search={in:p.get('in'),out:p.get('out'),adults:Number(p.get('adults')),children:Number(p.get('children')),babies:Number(p.get('babies')),plan:B.planId(p.get('plan')||'plan1')};B.validate(search);
 const encoded=p.get('rooms')||'';if(encoded.length>3000)throw new Error('Selección no válida.');rooms=JSON.parse(encoded);B.quoteGroup(search,rooms,C);
 $('detail-plan').value=search.plan;$('back-search').href='index.html?'+new URLSearchParams(search);
 if(window.FSP_RUNTIME?.delivery==='whatsapp')$('detail-mode').textContent='CONSULTA POR WHATSAPP · Cupo y reserva sujetos a confirmación de la finca.';
 if(live){$('detail-mode').textContent='RESERVAS DIRECTAS · Disponibilidad sujeta a corroboración.';const catalog=await U.api('/api/catalog?'+new URLSearchParams(search));C.units=catalog.units;result=await U.api('/api/quotes',{search,allocations:rooms});}else result=B.quoteGroup(search,rooms,C);
 document.title=result.rooms.map(r=>r.name).join(' + ')+' · Finca San Pedro';$('stay-title').textContent=result.rooms.length===1?result.rooms[0].name:'Tu propuesta para el grupo';$('stay-dates').textContent=`${U.date(search.in)} – ${U.date(search.out)} · ${result.nights} noche(s) · ${search.adults} de 13+, ${search.children} niños y ${search.babies} bebés`;
 $('selected-stay').innerHTML=result.rooms.map(r=>{const u=C.units.find(u=>u.id===r.unitId),images=gallery[u.id];return `<article class="selected-room"><h2>${U.esc(u.name)}</h2><div class="stay-gallery">${images.map(([src,caption],i)=>`<figure><a href="assets/${src}" target="_blank" rel="noopener"><img src="assets/${src}" alt="${U.esc(caption)}" ${i?'loading="lazy"':''}></a><figcaption>${U.esc(caption)}</figcaption></figure>`).join('')}</div><p>${U.esc(u.description)}</p><p>Capacidad máxima: ${u.capacity}, incluidos bebés · ${u.area} m². Para tu estadía: ${r.adults} de 13+, ${r.children} niños y ${r.babies} bebés.</p><p><strong>${U.esc(result.planName)}</strong>: ${U.esc(C.plans[search.plan].description)}</p><p>Coordina camas, alimentación y horarios con la finca antes de confirmar. ${u.id==='JUN-01'?'Tiene el acceso más fácil; consulta tus necesidades de movilidad.':'El acceso a la mayoría de alojamientos requiere escaleras.'}</p><details><summary>Precio de este alojamiento · ${U.money(r.total)}</summary>${U.breakdown(r)}</details></article>`;}).join('')+`<section class="selected-room"><h2>La experiencia en la finca</h2><div class="stay-gallery"><figure><img src="assets/desayuno.webp" alt="Desayuno servido en la finca" loading="lazy"><figcaption>Desayuno de la finca · foto referencial</figcaption></figure><figure><img src="assets/${search.plan==='plan2'?'plato-de-la-casa.webp':'ordeno.webp'}" alt="${search.plan==='plan2'?'Gastronomía de la finca':'Actividad de ordeño en la finca'}" loading="lazy"><figcaption>${search.plan==='plan2'?'Gastronomía de la finca · el menú se coordina':'Vida de la finca · actividad bajo coordinación'}</figcaption></figure></div><p>Estas fotos muestran servicios y actividades de la finca; no son otras habitaciones ni garantizan un menú o actividad sin coordinación previa.</p></section>`;
 $('detail-quote').innerHTML=`<p>${U.esc(result.planName)}</p>${U.breakdown(result)}${U.payment(result)}<p class="muted">Todos los precios mostrados incluyen IVA 15% y servicio 5%.</p>${result.corporate?'<p>Base para grupo; descuentos y condiciones institucionales sujetos a revisión.</p>':''}`;
 $('payment-amount').innerHTML=`Para estas fechas corresponde ${result.depositPercent===100?'el pago del 100%':'un anticipo del 50%'}: <strong>${U.money(result.deposit)}</strong>. ${result.balance?'El saldo será '+U.money(result.balance)+'.':'No queda saldo de alojamiento.'}`;$('reserve-selected').disabled=false;
 }catch(error){result=null;$('stay-title').textContent='Revisa tu consulta';$('detail-error').textContent=error.message;$('detail-quote').innerHTML='<p>No se puede reservar esta selección. Vuelve al buscador para revisar fechas, personas y cupo.</p>';$('reserve-selected').disabled=true;}
}
load();
