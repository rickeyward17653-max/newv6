const fs=require('fs'); const path=require('path'); const {SITES_DIR}=require('../config/paths'); const db=require('../utils/jsonDb'); const {sh}=require('../utils/shell'); const {detect,defaultDb}=require('./runtime.service'); const database=require('./database.service'); const docker=require('./docker.service'); const nginx=require('./nginx.service'); const cyber=require('./cyberpanel.service'); const jobs=require('./job.service'); const audit=require('./audit.service');
function nextPort(){ const sites=db.read('sites.json',[]); let p=4100; const used=new Set(sites.map(s=>s.port)); while(used.has(p)) p++; return p; }
function envText(env){ return Object.entries(env||{}).map(([k,v])=>`${k}=${String(v).replace(/\n/g,'')}`).join('\n')+'\n'; }
async function createWebsiteJob(payload){ const job=jobs.create('create_website','Create website '+payload.siteName,payload); setImmediate(()=>jobs.runJob(job, async(ctx)=>createWebsite(payload,ctx)).catch(()=>{})); return job; }
async function createWebsite(payload, ctx){
 const site=payload.siteName; const engine=payload.engine||'docker'; const branch=payload.branch||'main'; const repoUrl=payload.repoUrl; if(!site||!repoUrl) throw new Error('siteName and repoUrl required');
 const base=path.join(SITES_DIR,site); const source=path.join(base,'source'); fs.mkdirSync(base,{recursive:true});
 ctx.step('Clone GitHub/template source'); await sh(`rm -rf ${JSON.stringify(source)}`); const cloneUrl=payload.githubToken?repoUrl.replace('https://',`https://${payload.githubToken}@`):repoUrl; let r=await sh(`git clone --depth 1 --branch ${JSON.stringify(branch)} ${JSON.stringify(cloneUrl)} ${JSON.stringify(source)}`,{onData:ctx.log}); if(!r.ok) throw new Error('Git clone failed: '+r.err);
 ctx.step('Detect runtime'); const runtime=detect(source,payload.runtime||'auto'); ctx.log('Runtime: '+runtime);
 const dbReq=payload.database&&payload.database.mode?payload.database:defaultDb(runtime); let dbInfo=null; let env={...(payload.env||{})};
 if(dbReq.mode==='auto'){ ctx.step('Create matched database'); dbInfo=await database.createAutoDatabase(site,dbReq.type||'mysql',ctx); env={...database.buildEnvForDatabase(dbInfo),...env}; } else ctx.step('Database skipped');
 fs.writeFileSync(path.join(base,'.env'),envText(env)); fs.writeFileSync(path.join(source,'.env.mpp'),envText(env));
 let deployResult={};
 if(engine==='cyberpanel'){
   ctx.step('Check/Create CyberPanel website'); const cp=await cyber.createWebsite({domain:payload.domain,php:payload.phpVersion,owner:payload.cyberOwner},ctx.log);
   ctx.step('Clone source to CyberPanel document root'); await cyber.cloneToDocroot({repoUrl,branch,documentRoot:cp.documentRoot,token:payload.githubToken},ctx.log);
   fs.writeFileSync(path.join(cp.documentRoot,'.env'),envText(env));
   if(payload.issueSSL && payload.domain) { ctx.step('Issue CyberPanel SSL'); await cyber.issueSSL(payload.domain,ctx.log); }
   deployResult={engine:'cyberpanel',documentRoot:cp.documentRoot,cyberpanel:cp};
 } else {
   const port=nextPort(); ctx.step('Build and run Docker container'); const d=await docker.buildAndRun({site,sourceDir:source,runtime,port,env,logger:ctx.log}); deployResult={engine:'docker',...d};
   if(payload.domain){ ctx.step('Create Nginx proxy'); await nginx.createProxy({domain:payload.domain,port,site}); }
 }
 ctx.step('Health check'); if(deployResult.port){ await sh(`curl -fsS --max-time 8 http://127.0.0.1:${deployResult.port}/ >/dev/null || true`,{onData:ctx.log}); }
 const item={name:site,displayName:payload.displayName||site,engine,runtime,domain:payload.domain||'',repoUrl,branch,status:'running',lifecycle:'production',databaseId:dbInfo&&dbInfo.id,...deployResult,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}; db.upsertArray('sites.json',item,'name');
 const dep={id:'dep_'+Date.now(),site,engine,runtime,repoUrl,branch,status:'success',jobId:ctx.job.id,createdAt:new Date().toISOString(),databaseId:dbInfo&&dbInfo.id}; db.upsertArray('deployments.json',dep,'id'); audit.log('website.create',{site,engine,runtime,domain:payload.domain,database:dbInfo&&dbInfo.name}); return {site:item,deployment:dep,database:dbInfo&&{...dbInfo,password:undefined,databaseUrl:undefined}};
}
module.exports={createWebsiteJob,createWebsite,nextPort};
