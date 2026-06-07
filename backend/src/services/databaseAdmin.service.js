const db=require('../utils/jsonDb');
const {sh}=require('../utils/shell');
const database=require('./database.service');
async function list(){ return db.read('databases.json',[]); }
async function createManual({siteName,type='mysql',name}){ return database.createAutoDatabase(siteName||name,type,{}); }
async function testConnection(id){
  const row=db.read('databases.json',[]).find(x=>x.id===id); if(!row) throw new Error('Database not found');
  if(row.type==='mysql') return {ok:(await sh(`mysqladmin ping -h ${row.host} -P ${row.port} --silent`)).ok};
  return {ok:false,warning:'Connection test not implemented for '+row.type};
}
async function backup(id){
  const row=db.read('databases.json',[]).find(x=>x.id===id); if(!row) throw new Error('Database not found');
  const file=`/opt/multi-panel-pro/backups/db-${row.name}-${Date.now()}.sql`;
  if(row.type==='mysql') await sh(`mysqldump ${JSON.stringify(row.name)} > ${JSON.stringify(file)} 2>/dev/null || true`);
  return {file,status:'created-or-skipped'};
}
module.exports={list,createManual,testConnection,backup};
