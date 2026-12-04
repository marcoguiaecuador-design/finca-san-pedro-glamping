'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {Store}=require('./store.cjs');
const root=path.resolve(__dirname,'..');
function createServer({store=new Store(process.env.FSP_DB_PATH||path.join(__dirname,'data','reservas.sqlite')),token=process.env.FSP_ADMIN_TOKEN,host='127.0.0.1',port=8765}={}){
 if(typeof token!=='string'||token.length<24)throw new Error('Define FSP_ADMIN_TOKEN con al menos 24 caracteres. No se imprime ni guarda en el navegador.');
 const attempts=new Map();
 const json=(res,code,value)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));};
 const authorized=req=>{const actual=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+token);return actual.length===expected.length&&crypto.timingSafeEqual(actual,expected);};
 const server=http.createServer(async(req,res)=>{
 try{
 const base=`http://${host}:${server.address().port}`;
 // Host y origen exactos: sin CORS abierto ni confianza en cabeceras proxy.
 if(req.headers.host!==`${host}:${server.address().port}`){json(res,403,{error:'Host no permitido.'});return;}
 if(req.headers.origin&&req.headers.origin!==base){json(res,403,{error:'Origen no permitido.'});return;}
 const url=new URL(req.url,base),p=url.pathname;
 if(p.startsWith('/api/admin')&&!authorized(req)){
 const key=req.socket.remoteAddress||'local',n=attempts.get(key)||{count:0,time:Date.now()};if(Date.now()-n.time>60000){n.count=0;n.time=Date.now();}n.count++;attempts.set(key,n);
 json(res,n.count>20?429:401,{error:'Clave de administración requerida.'});return;
 }
 if(p.startsWith('/api/')&&!p.startsWith('/api/admin')){
 const key=(req.socket.remoteAddress||'local')+':public',now=Date.now();
 let bucket=attempts.get(key);if(!bucket||now-bucket.time>60000)bucket={count:0,time:now};
 bucket.count++;attempts.set(key,bucket);if(bucket.count>120){json(res,429,{error:'Demasiadas consultas. Espera un minuto.'});return;}
 }
 let input;
 if(req.method==='POST'){
 if(!String(req.headers['content-type']).startsWith('application/json')){json(res,415,{error:'Se requiere JSON.'});return;}
 let body='';for await(const chunk of req){body+=chunk;if(body.length>20000){json(res,413,{error:'Solicitud demasiado grande.'});return;}}
 try{input=JSON.parse(body);}catch{json(res,400,{error:'JSON no válido.'});return;}
 }
 if(req.method==='POST'&&p==='/api/quotes'){json(res,200,store.createQuote(input.search,input.allocations));return;}
 if(req.method==='POST'&&p==='/api/requests'){json(res,201,store.createRequest(input,req.headers['idempotency-key']));return;}
 if(req.method==='POST'&&p==='/api/admin/hold'){json(res,200,store.holdRequest(input.id,input.minutes,input.reviewed));return;}
 if(req.method==='POST'&&p==='/api/admin/confirm'){json(res,200,store.confirm(input.id,input.reviewed));return;}
 if(req.method==='POST'&&p==='/api/admin/cancel-request'){json(res,200,store.cancelRequest(input.id));return;}
 if(req.method==='POST'&&p==='/api/admin/blocks'){json(res,201,store.addBlock(input));return;}
 if(req.method==='POST'&&p==='/api/admin/release-block'){json(res,200,store.cancelBlock(input.id));return;}
 if(req.method==='POST'&&p==='/api/admin/unit-status'){json(res,200,store.setStatus(input.unitId,input.status));return;}
 if(req.method==='GET'&&p==='/api/admin/inbox'){json(res,200,store.inbox());return;}
 if(req.method==='GET'&&p==='/api/catalog'){
 const s={in:url.searchParams.get('in'),out:url.searchParams.get('out'),adults:Number(url.searchParams.get('adults')),children:Number(url.searchParams.get('children')),babies:Number(url.searchParams.get('babies')),plan:url.searchParams.get('plan')||'plan1'};json(res,200,store.catalog(s));return;
 }
 if(req.method==='GET'&&p==='/assets/runtime.js'){res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});res.end('window.FSP_RUNTIME={backend:true,localPilot:true};');return;}
 if(req.method==='GET'&&(p==='/'||p==='/index.html'||p==='/estadia.html'||p==='/admin.html'||/^\/assets\/[a-zA-Z0-9_.-]+$/.test(p))){
 const filename=path.join(root,p==='/'?'index.html':p.slice(1));
 const ext=path.extname(filename),types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.png':'image/png','.webp':'image/webp'};
 if(!types[ext]||!fs.existsSync(filename)){json(res,404,{error:'Archivo no encontrado.'});return;}
 res.writeHead(200,{'Content-Type':types[ext],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'});fs.createReadStream(filename).pipe(res);return;
 }
 json(res,404,{error:'Ruta no encontrada.'});
 }catch(e){const conflict=/CONFLICT|OVERLAP|UNIQUE constraint/.test(e.message);json(res,conflict?409:400,{error:/OVERLAP/.test(e.message)?'La unidad ya tiene una reserva o bloqueo en esas fechas.':e.message});}
 });
 return {server,store,listen:()=>new Promise(resolve=>server.listen(port,host,()=>resolve(server.address())))};
}
if(require.main===module){const app=createServer({port:Number(process.env.PORT||8765)});app.listen().then(a=>console.log(`Piloto local: http://127.0.0.1:${a.port} · administración: /admin.html · no publicado`));}
module.exports={createServer};
