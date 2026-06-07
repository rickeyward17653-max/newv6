require('dotenv').config({path:process.env.ENV_FILE||'/opt/multi-panel-pro/data/env'});
const fs=require('fs'); const {DATA_DIR,SITES_DIR,BACKUPS_DIR,RELEASES_DIR,LOGS_DIR}=require('./config/paths'); [DATA_DIR,SITES_DIR,BACKUPS_DIR,RELEASES_DIR,LOGS_DIR].forEach(d=>fs.mkdirSync(d,{recursive:true}));
const app=require('./app'); const port=process.env.PORT||3000; const host=process.env.HOST||'127.0.0.1'; app.listen(port,host,()=>console.log(`Multi Panel Pro v5 listening on ${host}:${port}`));
