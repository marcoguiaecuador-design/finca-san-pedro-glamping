const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const home=read('docs/index.html'),source=read('motor-reservas/assets/config.js'),published=read('docs/reservas/assets/config.js');assert.equal(source,published);
for(const id of ['experiencias','gastronomia','eventos','galeria','precheckin','preguntas'])assert.ok(home.includes('id="'+id+'"'),id);
assert.match(home,/class="nav-cta"[^>]*href="reservas\//);assert.match(home,/reservas\/\?alojamiento=DOMO-01/);assert.match(home,/https:\/\/ee.kobotoolbox.org\/x\/whocN5J7/);
assert.match(read('docs/reservas/assets/runtime.js'),/delivery:'whatsapp'/);assert.match(read('docs/reservas/assets/runtime.js'),/homeUrl:'\.\.\/'/);
for(const name of ['admin.html','backend','data','assets/admin.js'])assert.equal(fs.existsSync(path.join(root,'docs/reservas',name)),false,name);
for(const file of ['index.html','estadia.html']){const html=read('docs/reservas/'+file);for(const [,asset]of html.matchAll(/(?:href|src)="(assets\/[^"?#]+)"/g))assert.ok(fs.existsSync(path.join(root,'docs/reservas',asset)),asset);}
const C=require('../motor-reservas/assets/config.js'),B=require('../motor-reservas/assets/booking.js');
const labels=C.units.map(u=>({dataset:{reservationPrice:u.id,plan:'plan1'},textContent:''}));
vm.runInNewContext(read('docs/reservas-enlaces.js'),{window:{FSP_CONFIG:C,FSP_BOOKING:B},Intl,document:{querySelectorAll:()=>labels}});assert.match(labels.find(x=>x.dataset.reservationPrice==='JUN-01').textContent,/120/);
console.log('Integración verificada: portada conservada, enlaces correctos, tarifas compartidas y publicación sin backend ni datos.');
