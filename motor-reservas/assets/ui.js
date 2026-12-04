(function(){
'use strict';
const C=window.FSP_CONFIG,B=window.FSP_BOOKING;
const money=c=>new Intl.NumberFormat('es-EC',{style:'currency',currency:C.currency,minimumFractionDigits:0,maximumFractionDigits:0}).format(c/100);
const date=v=>new Intl.DateTimeFormat('es-EC',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z'));
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path,input,key){const r=await fetch(path,{method:input?'POST':'GET',headers:input?{'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})}:{},...(input?{body:JSON.stringify(input)}:{})});const d=await r.json();if(!r.ok)throw new Error(d.error||'No se pudo completar la consulta.');return d;}
function detailUrl(s,rooms){return 'estadia.html?'+new URLSearchParams({...s,rooms:JSON.stringify(rooms.map(r=>({unitId:r.unitId,...B.party(r)})))});}
function breakdown(q){return `<dl class="card-breakdown">${q.rooms?q.rooms.map(r=>`<div><dt>${esc(r.name)}</dt><dd>${money(r.total)}</dd></div>`).join(''):''}<div class="total"><dt>Total de la estadía</dt><dd>${money(q.total)}</dd></div></dl><p class="muted">Incluye el plan elegido y los huéspedes indicados, IVA 15% y servicio 5%.</p>`;}
function payment(q){return `<div class="payment-summary"><p><strong>${q.depositPercent===100?'Pago para reservar (100%)':'Anticipo para reservar (50%)'}: ${money(q.deposit)}</strong></p>${q.balance?`<p>Saldo pendiente: <strong>${money(q.balance)}</strong>. ${q.balanceDueDate?'Pagar hasta el '+date(q.balanceDueDate)+' a las 14h00 (72 horas antes de llegar).':q.balanceNote}</p>`:'<p>La fecha de llegada está dentro de los próximos 7 días; corresponde el 100% según la política.</p>'}<p class="muted">No se realiza un cobro en esta consulta. Revisa las condiciones de cancelación antes de reservar.</p></div>`;}
function initRequest(getContext){
 const $=id=>document.getElementById(id),live=window.FSP_RUNTIME?.backend===true,manual=window.FSP_RUNTIME?.delivery==='whatsapp';let key=null,busy=false;
 function reset(){key=null;$('draft').hidden=true;$('message').value='';$('whatsapp-link').removeAttribute('href');$('form-error').textContent='';$('copy-result').textContent='';}
 $('dialog-mode').textContent=live?'SOLICITUD PARA REVISIÓN':manual?'CONSULTA POR WHATSAPP':'DEMO · SIN ENVÍO';$('dialog-help').textContent=live?'Revisaremos disponibilidad, condiciones y anticipo antes de comunicarte la confirmación.':manual?'Prepararemos tu consulta con fechas, huéspedes y precio. Abre WhatsApp y pulsa Enviar para que la finca la reciba.':'Esta demo prepara un mensaje de consulta. No guarda ni confirma reservas.';
 const label=()=>live?'Solicitar reserva para revisión':manual?'Preparar mi solicitud por WhatsApp':'Preparar consulta de reserva';$('submit-request').textContent=label();
 $('close-dialog').addEventListener('click',()=>$('request-dialog').close());$('review-conditions').addEventListener('click',()=>$('request-dialog').close());$('request-form').addEventListener('input',reset);
 $('request-form').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;const {search:s,result:q}=getContext();if(!q)return;
 const name=$('contact-name').value.trim(),contact=$('contact-channel').value.trim(),method=$('payment').value,notes=$('notes').value.trim();
 if(!name||!contact)return;
 const message=`SOLICITUD DE RESERVA · PENDIENTE DE REVISIÓN\n${name} · ${contact}\n${q.planName}\nLlegada ${s.in} · salida ${s.out}\n${s.adults} de 13+, ${s.children} niños, ${s.babies} bebés\n${q.rooms.map(r=>`${r.name}: ${r.adults} de 13+, ${r.children} niños y ${r.babies} bebés · ${money(r.total)}`).join('\n')}\nTotal (IVA y servicio 5% incluidos): ${money(q.total)}\n${q.depositPercent===100?'Pago':'Anticipo'} ${q.depositPercent}%: ${money(q.deposit)}\nSaldo: ${money(q.balance)}. ${q.balanceDueDate?'Hasta '+q.balanceDueDate+' 14h00.':q.balanceNote}\nMétodo preferido: ${method}\n${notes}\nSolicito corroborar disponibilidad y condiciones. ${method.startsWith('Tarjeta')?'Solicito un enlace de pago o código QR por el importe correspondiente.':''}\nNo constituye confirmación ni comprobante de pago.`;
 busy=true;$('submit-request').disabled=true;
 try{let status=manual?'Solicitud preparada. Abre WhatsApp y pulsa Enviar para que administración la reciba. Aún no está confirmada.':'Borrador preparado. No se guardó ni envió a administración.';
 if(live){key??=crypto.randomUUID();const r=await api('/api/requests',{quoteId:q.quoteId,name,contact,notes:(method+' · '+notes).slice(0,400),consent:$('consent').checked},key);status=`Solicitud ${r.id} recibida. Te contactaremos para corroborar disponibilidad y confirmar tu reserva. Aún no se ha realizado ningún cobro.`;}
 $('request-status').textContent=status;$('message').value=message;$('whatsapp-link').href=`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(message)}`;$('draft').hidden=false;
 }catch(error){$('draft').hidden=false;$('request-status').textContent='No se pudo acreditar el registro. Reintenta con los mismos datos o actualiza la consulta si venció.';$('form-error').textContent=error.message;}
 finally{busy=false;$('submit-request').disabled=false;$('submit-request').textContent=label();}
 });
 $('copy-message').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('message').value);$('copy-result').textContent='Mensaje copiado; no enviado.';}catch{$('message').focus();$('message').select();$('copy-result').textContent='Copia el texto seleccionado con Ctrl+C o el menú del navegador.';}});
 return {open(){reset();const {result:q}=getContext();$('dialog-quote').innerHTML=`<p><strong>${esc(q.planName)} · ${money(q.total)}</strong></p>${payment(q)}`;$('request-dialog').showModal();},reset};
}
window.FSP_UI={money,date,esc,api,detailUrl,breakdown,payment,initRequest};
})();
