const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const B=require('../assets/booking.js'),C=require('../assets/config.js');
function page(){
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,{value:'',innerHTML:'',textContent:'',listeners:{},addEventListener(event,fn){this.listeners[event]=fn;}});return elements.get(id);};
 for(const [id,value]of Object.entries({adults:'2',children:'0',babies:'0',plan:'plan1'}))get(id).value=value;
 const context=vm.createContext({window:{FSP_CONFIG:structuredClone(C),FSP_BOOKING:B,FSP_RUNTIME:{backend:false}},document:{getElementById:get},location:{search:''},URLSearchParams,Intl,Date});
 for(const file of ['ui.js','app.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets',file),'utf8'),context);
 return {get,async search(n,children=0,babies=0){get('arrival').value=B.addDays(B.today(),20);get('departure').value=B.addDays(B.today(),21);get('adults').value=String(n);get('children').value=String(children);get('babies').value=String(babies);await get('search-form').listeners.submit({preventDefault(){}});return get('units').innerHTML;}};
}
const ids=html=>[...html.matchAll(/aria-labelledby="title-([^"]+)"/g)].map(m=>m[1]);
test('inicio sin precios; consulta de pareja muestra todas; editar oculta cotización anterior',async()=>{
 const p=page();assert.equal(ids(p.get('units').innerHTML).length,6);assert.doesNotMatch(p.get('units').innerHTML,/\$|<strong>/);
 assert.equal(ids(await p.search(2)).length,6);assert.match(p.get('units').innerHTML,/\$/);
 p.get('search-form').listeners.input();assert.doesNotMatch(p.get('units').innerHTML,/\$|<strong>/);
});
test('3 y 4 personas excluyen habitaciones de pareja; bebés cuentan en capacidad',async()=>{
 for(const [adults,children,babies]of [[3,0,0],[4,0,0],[2,1,1]]){
  const html=await page().search(adults,children,babies);assert.deepEqual(ids(html),['DOMO-01','MAS-01','DEL-01']);assert.doesNotMatch(html,/Capacidad insuficiente|redonde/i);
 }
 assert.deepEqual(ids(await page().search(5)),['MAS-01','DEL-01']);
});
test('6 personas ven exclusivamente alojamientos de una propuesta completa',async()=>{
 const p=page(),html=await p.search(6),shown=ids(html);assert.ok(shown.length>1);assert.ok(shown.length<6);
 for(const id of shown)assert.match(p.get('selection').innerHTML,new RegExp(C.units.find(u=>u.id===id).name));
 assert.match(p.get('selection').innerHTML,/Ver propuesta completa/);assert.doesNotMatch(html,/Capacidad insuficiente/);
});
test('páginas comerciales sin detalles internos; conservan políticas y seguridad',()=>{
 for(const file of ['index.html','estadia.html']){
  const html=fs.readFileSync(path.join(__dirname,'..',file),'utf8');assert.doesNotMatch(html,/redonde|PayPhone|SQLite|backend|API de cobro|correo en cola/i);assert.match(html,/cancelaciones|Cancelaciones/);assert.match(html,/tarjetas de crédito y débito/);
 }
 const html=fs.readFileSync(path.join(__dirname,'../estadia.html'),'utf8');assert.match(html,/CVV ni claves/);assert.match(html,/id="consent" type="checkbox" required/);assert.match(html,/href="#cancelaciones" id="review-conditions"/);
});

test('cada opción elegible ofrece elección directa y conserva fotos y detalles',async()=>{
 const html=await page().search(4);assert.equal((html.match(/Elegir esta habitación/g)||[]).length,3);assert.equal((html.match(/Ver fotos y detalles/g)||[]).length,3);
});
test('FAQs agrupa acceso, condiciones y las nueve respuestas en ambas páginas',()=>{
 for(const name of ['index.html','estadia.html']){
  const html=fs.readFileSync(path.join(__dirname,'..',name),'utf8');const faq=html.split('id="faqs"')[1].split('</section>')[0];assert.equal((faq.match(/<details/g)||[]).length,9);assert.match(faq,/id="ubicacion"/);assert.match(faq,/id="politicas"/);assert.match(faq,/id="tarifas"/);
 }
});
