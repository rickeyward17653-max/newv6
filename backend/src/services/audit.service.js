const db=require('../utils/jsonDb');
function log(action, meta={}, user='system'){ const arr=db.read('audit.json',[]); arr.unshift({id:'audit_'+Date.now(),action,user,meta,at:new Date().toISOString()}); db.write('audit.json',arr.slice(0,2000)); }
module.exports={log};
