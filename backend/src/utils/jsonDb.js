const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('../config/paths');
function ensure(){ fs.mkdirSync(DATA_DIR,{recursive:true}); }
function file(name){ ensure(); return path.join(DATA_DIR,name); }
function read(name, fallback){ try { return JSON.parse(fs.readFileSync(file(name),'utf8')); } catch { return fallback; } }
function write(name, data){ ensure(); const f=file(name); const tmp=f+'.tmp'; fs.writeFileSync(tmp, JSON.stringify(data,null,2)); fs.renameSync(tmp,f); }
function upsertArray(name, item, key='id'){ const arr=read(name,[]); const idx=arr.findIndex(x=>x[key]===item[key]); if(idx>=0) arr[idx]={...arr[idx],...item}; else arr.unshift(item); write(name,arr); return item; }
module.exports={read,write,upsertArray,file};
