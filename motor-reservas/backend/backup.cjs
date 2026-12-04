'use strict';
const {DatabaseSync,backup}=require('node:sqlite');
const fs=require('node:fs'),path=require('node:path');
async function makeBackup(source,destination){
 if(path.resolve(source)===path.resolve(destination)||fs.existsSync(destination))throw new Error('Elige un destino nuevo, distinto de la base original.');
 const db=new DatabaseSync(source,{readOnly:true});
 try{await backup(db,destination);}finally{db.close();}
 const restored=new DatabaseSync(destination,{readOnly:true});
 try{const row=restored.prepare('PRAGMA integrity_check').get();if(Object.values(row)[0]!=='ok')throw new Error('Falló la verificación de integridad.');}finally{restored.close();}
 fs.chmodSync(destination,0o600);return destination;
}
if(require.main===module){const dest=process.argv[2];if(!dest)throw new Error('Uso: node backend/backup.cjs /ruta/privada/respaldo-nuevo.sqlite');makeBackup(process.env.FSP_DB_PATH||path.join(__dirname,'data','reservas.sqlite'),dest).then(()=>console.log('Respaldo creado y verificado.')).catch(e=>{console.error(e.message);process.exitCode=1;});}
module.exports={makeBackup};
