'use strict';
const {DatabaseSync}=require('node:sqlite');
const {randomUUID,createHash}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const B=require('../assets/booking.js'),defaults=require('../assets/config.js');
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
class Store{
 constructor(file,{clock=()=>new Date()}={}){
 this.clock=clock;this.inTransaction=false;if(file!==':memory:')fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
 this.db=new DatabaseSync(file);this.db.exec(`PRAGMA foreign_keys=ON;PRAGMA busy_timeout=5000;PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS units(id TEXT PRIMARY KEY,status TEXT NOT NULL CHECK(status IN ('operational','verify','maintenance')));
 CREATE TABLE IF NOT EXISTS quotes(id TEXT PRIMARY KEY,payload TEXT NOT NULL,result TEXT NOT NULL,expires_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY,idempotency_key TEXT NOT NULL UNIQUE,payload_hash TEXT NOT NULL,quote_id TEXT NOT NULL UNIQUE REFERENCES quotes(id),name TEXT NOT NULL,contact TEXT NOT NULL,notes TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('inquiry','confirmed','cancelled')),created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS blocks(id TEXT PRIMARY KEY,unit_id TEXT NOT NULL REFERENCES units(id),arrival TEXT NOT NULL,departure TEXT NOT NULL CHECK(departure>arrival),kind TEXT NOT NULL CHECK(kind IN ('reservation','maintenance','external')),request_id TEXT REFERENCES requests(id),reference TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)));
 CREATE TRIGGER IF NOT EXISTS no_overlap_insert BEFORE INSERT ON blocks WHEN NEW.active=1 BEGIN
 SELECT RAISE(ABORT,'OVERLAP') WHERE EXISTS(SELECT 1 FROM blocks WHERE active=1 AND unit_id=NEW.unit_id AND arrival<NEW.departure AND departure>NEW.arrival); END;
 CREATE TRIGGER IF NOT EXISTS no_overlap_update BEFORE UPDATE ON blocks WHEN NEW.active=1 BEGIN
 SELECT RAISE(ABORT,'OVERLAP') WHERE EXISTS(SELECT 1 FROM blocks WHERE active=1 AND id<>NEW.id AND unit_id=NEW.unit_id AND arrival<NEW.departure AND departure>NEW.arrival); END;
 CREATE TABLE IF NOT EXISTS request_holds(request_id TEXT PRIMARY KEY REFERENCES requests(id),expires_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor TEXT NOT NULL,action TEXT NOT NULL,entity TEXT NOT NULL,details TEXT NOT NULL,created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS outbox(id TEXT PRIMARY KEY,request_id TEXT NOT NULL REFERENCES requests(id),status TEXT NOT NULL DEFAULT 'pending',attempts INTEGER NOT NULL DEFAULT 0,last_error TEXT,created_at TEXT NOT NULL,sent_at TEXT);
 `);
 const insert=this.db.prepare('INSERT OR IGNORE INTO units VALUES (?,?)');for(const u of defaults.units)insert.run(u.id,u.status);
 }
 now(){return this.clock().toISOString();}
 current(){return B.today(this.clock());}
 config(){const states=this.db.prepare('SELECT * FROM units').all();return {...defaults,units:defaults.units.map(u=>({...u,status:states.find(s=>s.id===u.id).status}))};}
 transaction(fn){this.db.exec('BEGIN IMMEDIATE');this.inTransaction=true;try{const value=fn();this.db.exec('COMMIT');return value;}catch(e){this.db.exec('ROLLBACK');throw e;}finally{this.inTransaction=false;}}
 audit(action,entity,details,actor='administracion'){this.db.prepare('INSERT INTO audit(actor,action,entity,details,created_at)VALUES(?,?,?,?,?)').run(actor,action,entity,JSON.stringify(details),this.now());}
 releaseExpiredHolds(){if(!this.inTransaction)return this.transaction(()=>this.releaseExpiredHolds());const expired=this.db.prepare('SELECT request_id FROM request_holds WHERE expires_at<=?').all(this.now());for(const h of expired){this.db.prepare("UPDATE blocks SET active=0 WHERE request_id=? AND EXISTS(SELECT 1 FROM requests WHERE id=? AND status='inquiry')").run(h.request_id,h.request_id);this.db.prepare('DELETE FROM request_holds WHERE request_id=?').run(h.request_id);this.audit('EXPIRE_HOLD',h.request_id,{},'sistema');}}
 blocks(){this.releaseExpiredHolds();return this.db.prepare('SELECT id,unit_id AS unitId,arrival AS "in",departure AS "out",kind,reference,request_id AS requestId FROM blocks WHERE active=1 ORDER BY arrival').all();}
 catalog(s){B.validate(s,this.current());const config=this.config(),blocks=this.blocks();return {units:config.units,blockedUnitIds:config.units.filter(u=>blocks.some(b=>b.unitId===u.id&&B.overlaps(s,b))).map(u=>u.id),checkedAt:this.now(),priceVersion:config.priceVersion};}
 ensureAvailable(s,rooms,excludeRequestId=null){const c=this.config(),blocks=this.blocks().filter(b=>!excludeRequestId||b.requestId!==excludeRequestId);for(const r of rooms){const u=c.units.find(u=>u.id===r.unitId);if(!u||!B.availability(u,s,blocks,true).selectable)throw new Error('CONFLICT: Una habitación ya no tiene cupo o no está operativa.');}}
 createQuote(s,allocations){return this.transaction(()=>{
 const c=this.config();B.validate(s,this.current());
 let result;if(allocations){result=B.quoteGroup(s,allocations,c,this.current());}else result=B.suggest(s,c,this.blocks(),this.current(),true);
 if(!result)throw new Error('CONFLICT: No hay una distribución completa para el grupo en estas fechas.');
 this.ensureAvailable(s,result.rooms);
 const id=randomUUID(),expiresAt=new Date(this.clock().getTime()+15*60000).toISOString();
 this.db.prepare('INSERT INTO quotes VALUES(?,?,?,?)').run(id,JSON.stringify(s),JSON.stringify(result),expiresAt);
 return {...result,quoteId:id,expiresAt,availability:'local-calendar',binding:false};
 });}
 createRequest(input,key){
 if(typeof key!=='string'||!/^[a-f0-9-]{36}$/i.test(key))throw new Error('Se requiere clave de idempotencia UUID.');
 for(const field of ['name','contact'])if(typeof input[field]!=='string'||!input[field].trim()||input[field].length>140)throw new Error('Completa nombre y contacto (máximo 140 caracteres).');
 if(input.consent!==true||typeof input.quoteId!=='string'||typeof input.notes!=='string'||input.notes.length>400)throw new Error('Verifica aceptación, cotización y comentarios.');
 const fingerprint=hash({quoteId:input.quoteId,name:input.name.trim(),contact:input.contact.trim(),notes:input.notes,consent:input.consent});
 return this.transaction(()=>{
 const existing=this.db.prepare('SELECT id,payload_hash,status FROM requests WHERE idempotency_key=?').get(key);
 if(existing){if(existing.payload_hash!==fingerprint)throw new Error('CONFLICT: Reintento con datos distintos.');return {id:existing.id,status:existing.status,replayed:true,notification:'registered-in-inbox'};}
 const q=this.db.prepare('SELECT * FROM quotes WHERE id=?').get(input.quoteId);
 if(!q||q.expires_at<=this.now())throw new Error('CONFLICT: La cotización venció. Recalcula antes de solicitar.');
 const s=JSON.parse(q.payload),result=JSON.parse(q.result);
 if(result.priceVersion!==this.config().priceVersion)throw new Error('CONFLICT: Cambió la tarifa; recalcula.');
 this.ensureAvailable(s,result.rooms);
 const prior=this.db.prepare('SELECT id FROM requests WHERE quote_id=?').get(q.id);if(prior)throw new Error('CONFLICT: Esta cotización ya tiene una solicitud. Reutiliza la clave original o recalcula.');
 const id=randomUUID();this.db.prepare('INSERT INTO requests VALUES(?,?,?,?,?,?,?,?,?)').run(id,key,fingerprint,q.id,input.name.trim(),input.contact.trim(),input.notes,'inquiry',this.now());
 this.db.prepare('INSERT INTO outbox(id,request_id,created_at) VALUES(?,?,?)').run(randomUUID(),id,this.now());
 this.audit('CREATE_INQUIRY',id,{quoteId:q.id},'public-web');
 return {id,status:'inquiry',notification:'registered-in-inbox',email:'queued-not-confirmed',inventoryBlocked:false};
 });
 }
 holdRequest(id,minutes,reviewed){if(reviewed!==true||![30,60,120].includes(minutes))throw new Error('Revisa la solicitud y elige 30, 60 o 120 minutos.');return this.transaction(()=>{
 this.releaseExpiredHolds();const request=this.db.prepare("SELECT * FROM requests WHERE id=? AND status='inquiry'").get(id);if(!request)throw new Error('Solicitud pendiente no encontrada.');
 const q=this.db.prepare('SELECT * FROM quotes WHERE id=?').get(request.quote_id),s=JSON.parse(q.payload),result=JSON.parse(q.result),recalculated=B.quoteGroup(s,result.rooms,this.config(),this.current());
 if(result.priceVersion!==this.config().priceVersion||result.total!==recalculated.total)throw new Error('CONFLICT: La tarifa cambió; emite una nueva cotización.');
 this.ensureAvailable(s,result.rooms,id);
 const expiresAt=new Date(this.clock().getTime()+minutes*60000).toISOString();
 const current=this.db.prepare('SELECT request_id FROM request_holds WHERE request_id=?').get(id);
 if(!current)for(const r of result.rooms)this.db.prepare('INSERT INTO blocks VALUES(?,?,?,?,?,?,?,1)').run(randomUUID(),r.unitId,s.in,s.out,'reservation',id,`Retención temporal ${id}`);
 this.db.prepare('INSERT INTO request_holds VALUES(?,?) ON CONFLICT(request_id) DO UPDATE SET expires_at=excluded.expires_at').run(id,expiresAt);this.audit('HOLD_FOR_PAYMENT',id,{minutes,expiresAt});return {id,status:'inquiry',holdExpiresAt:expiresAt};
 });}
 confirm(id,reviewed){if(reviewed!==true)throw new Error('Corrobora identidad, tarifa, política y anticipo antes de confirmar.');return this.transaction(()=>{
 const request=this.db.prepare('SELECT * FROM requests WHERE id=?').get(id);if(!request)throw new Error('Solicitud no encontrada.');
 if(request.status==='confirmed')return {id,status:'confirmed',replayed:true};
 if(request.status!=='inquiry')throw new Error('CONFLICT: La solicitud ya fue cancelada.');
 const q=this.db.prepare('SELECT * FROM quotes WHERE id=?').get(request.quote_id),s=JSON.parse(q.payload),result=JSON.parse(q.result);
 B.validate(s,this.current());
 const recalculated=B.quoteGroup(s,result.rooms,this.config(),this.current());
 if(result.priceVersion!==this.config().priceVersion||result.total!==recalculated.total)throw new Error('CONFLICT: La tarifa cambió. Emitir una cotización nueva y obtener aceptación.');
 this.ensureAvailable(s,result.rooms,id);
 const held=this.db.prepare('SELECT request_id FROM request_holds WHERE request_id=?').get(id);
 if(!held)for(const r of result.rooms)this.db.prepare('INSERT INTO blocks VALUES(?,?,?,?,?,?,?,1)').run(randomUUID(),r.unitId,s.in,s.out,'reservation',id,`Solicitud ${id}`);
 this.db.prepare('DELETE FROM request_holds WHERE request_id=?').run(id);this.db.prepare('UPDATE blocks SET reference=? WHERE request_id=? AND active=1').run(`Reserva ${id}`,id);
 this.db.prepare("UPDATE requests SET status='confirmed' WHERE id=?").run(id);this.audit('CONFIRM',id,{rooms:result.rooms.map(r=>r.unitId),reviewed:true});
 return {id,status:'confirmed'};
 });}
 cancelRequest(id){return this.transaction(()=>{
 const r=this.db.prepare('SELECT status FROM requests WHERE id=?').get(id);if(!r)throw new Error('Solicitud no encontrada.');
 this.db.prepare("UPDATE requests SET status='cancelled' WHERE id=?").run(id);this.db.prepare('UPDATE blocks SET active=0 WHERE request_id=?').run(id);this.db.prepare('DELETE FROM request_holds WHERE request_id=?').run(id);this.audit('CANCEL',id,{previous:r.status});return {id,status:'cancelled'};
 });}
 addBlock(input){return this.transaction(()=>{
 const c=this.config(),u=c.units.find(u=>u.id===input.unitId);if(!u)throw new Error('Unidad no válida.');
 B.validate({in:input.in,out:input.out,adults:1,children:0,babies:0},this.current());
 if(!['external','maintenance'].includes(input.kind)||typeof input.reference!=='string'||!input.reference.trim()||input.reference.length>140)throw new Error('Indica tipo y referencia interna (sin datos sensibles).');
 const id=randomUUID();this.db.prepare('INSERT INTO blocks VALUES(?,?,?,?,?,?,?,1)').run(id,u.id,input.in,input.out,input.kind,null,input.reference);
 this.audit('BLOCK',id,input);return {id};
 });}
 cancelBlock(id){return this.transaction(()=>{
 const b=this.db.prepare('SELECT * FROM blocks WHERE id=? AND active=1').get(id);if(!b)throw new Error('Bloqueo no encontrado.');
 if(b.request_id)throw new Error('Cancela la solicitud completa para liberar todas sus habitaciones.');
 this.db.prepare('UPDATE blocks SET active=0 WHERE id=?').run(id);this.audit('RELEASE_BLOCK',id,{unitId:b.unit_id});return {id};
 });}
 setStatus(unitId,status){if(!['operational','verify','maintenance'].includes(status)||!defaults.units.some(u=>u.id===unitId))throw new Error('Estado o unidad no válidos.');return this.transaction(()=>{
 const old=this.db.prepare('SELECT status FROM units WHERE id=?').get(unitId);this.db.prepare('UPDATE units SET status=? WHERE id=?').run(status,unitId);this.audit('UNIT_STATUS',unitId,{before:old.status,after:status});return {unitId,status};
 });}
 inbox(){this.releaseExpiredHolds();return {requests:this.db.prepare('SELECT r.*,q.payload,q.result,q.expires_at,(SELECT expires_at FROM request_holds WHERE request_id=r.id) AS hold_expires_at,(SELECT status FROM outbox WHERE request_id=r.id) AS email_status FROM requests r JOIN quotes q ON q.id=r.quote_id ORDER BY r.created_at DESC LIMIT 200').all(),blocks:this.blocks(),units:this.config().units,audit:this.db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 50').all(),notifications:this.db.prepare("SELECT status,count(*) AS count FROM outbox GROUP BY status").all()};}
 close(){this.db.close();}
}
module.exports={Store};
