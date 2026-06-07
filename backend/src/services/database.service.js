const crypto=require('crypto'); const db=require('../utils/jsonDb'); const {sh}=require('../utils/shell'); const audit=require('./audit.service');
function safeName(site){ return 'mpp_'+site.replace(/-/g,'_').replace(/[^a-z0-9_]/g,'').slice(0,32); }
async function ensureMysql(){ const r=await sh('command -v mysql >/dev/null 2>&1'); return r.ok; }
async function createAutoDatabase(site, type='mysql', ctx={}){
  const name=safeName(site); const user=(name+'_u').slice(0,32); const pass=crypto.randomBytes(18).toString('base64').replace(/[^A-Za-z0-9]/g,'').slice(0,24);
  if(type==='none') return null;
  if(type!=='mysql' && type!=='postgres') throw new Error('Only mysql/postgres metadata supported in v5; mysql has best support');
  let created=false, warning=null;
  if(type==='mysql'){
    const has=await ensureMysql();
    if(has){
      const sql=`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE USER IF NOT EXISTS '${user}'@'%' IDENTIFIED BY '${pass}'; CREATE USER IF NOT EXISTS '${user}'@'localhost' IDENTIFIED BY '${pass}'; GRANT ALL PRIVILEGES ON \`${name}\`.* TO '${user}'@'%'; GRANT ALL PRIVILEGES ON \`${name}\`.* TO '${user}'@'localhost'; FLUSH PRIVILEGES;`;
      const r=await sh(`mysql -uroot -e ${JSON.stringify(sql)}`);
      if(r.ok) created=true; else warning='mysql command failed: '+r.err;
    } else warning='mysql client/server not installed; saved metadata and env only';
  } else warning='postgres auto-create not installed in v5; saved metadata only';
  const item={id:'db_'+site,type,name,user,host:type==='mysql'?'127.0.0.1':'127.0.0.1',port:type==='mysql'?3306:5432,assignedSite:site,status:created?'created':'metadata-only',warning,createdAt:new Date().toISOString()};
  db.upsertArray('databases.json',item,'id');
  const secrets=db.read('secrets.json',{}); secrets.databases=secrets.databases||{}; secrets.databases[item.id]={password:pass,databaseUrl:type==='mysql'?`mysql://${user}:${pass}@127.0.0.1:3306/${name}`:`postgres://${user}:${pass}@127.0.0.1:5432/${name}`,updatedAt:new Date().toISOString()}; db.write('secrets.json',secrets);
  audit.log('database.create',{site,type,name,status:item.status});
  return {...item,password:pass,databaseUrl:secrets.databases[item.id].databaseUrl};
}
function buildEnvForDatabase(d){ if(!d) return {}; return {DATABASE_URL:d.databaseUrl,DB_CONNECTION:d.type==='mysql'?'mysql':'pgsql',DB_HOST:d.host,DB_PORT:String(d.port),DB_DATABASE:d.name,DB_USERNAME:d.user,DB_PASSWORD:d.password,WORDPRESS_DB_HOST:d.host+':'+d.port,WORDPRESS_DB_NAME:d.name,WORDPRESS_DB_USER:d.user,WORDPRESS_DB_PASSWORD:d.password}; }
module.exports={createAutoDatabase,buildEnvForDatabase};
