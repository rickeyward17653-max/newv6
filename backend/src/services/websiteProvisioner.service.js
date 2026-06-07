const fs=require('fs');
const path=require('path');
const crypto=require('crypto');
const {SITES_DIR}=require('../config/paths');
const db=require('../utils/jsonDb');
const {sh}=require('../utils/shell');
const runtime=require('./runtime.service');
const database=require('./database.service');
const docker=require('./docker.service');
const nginx=require('./nginx.service');
const cyberpanel=require('./cyberpanel.service');
const audit=require('./audit.service');

function normalizeSiteName(name){
  if(!/^[a-z0-9][a-z0-9-]{1,60}$/.test(name||'')) throw new Error('Invalid site name. Use lowercase letters, numbers and dash only.');
  return name;
}
function normalizeGithubUrl(url){
  if(!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(\.git)?$/.test(url||'')) throw new Error('Invalid GitHub URL');
  return url.endsWith('.git')?url:url+'.git';
}
function buildEnvFile(env){ return Object.entries(env||{}).map(([k,v])=>`${k}=${String(v).replace(/\r?\n/g,'')}`).join('\n')+'\n'; }
function databaseDefaultForRuntime(rt){
  if(['laravel','wordpress','woocommerce'].includes(rt)) return {mode:'auto',type:'mysql'};
  return {mode:'none',type:'none'};
}
async function cloneSource({repoUrl,branch,token,sourceDir,log}){
  fs.rmSync(sourceDir,{recursive:true,force:true});
  fs.mkdirSync(path.dirname(sourceDir),{recursive:true});
  const url=token?repoUrl.replace('https://',`https://${token}@`):repoUrl;
  const result=await sh(`git clone --depth 1 --branch ${JSON.stringify(branch||'main')} ${JSON.stringify(url)} ${JSON.stringify(sourceDir)}`,{onData:log});
  if(!result.ok) throw new Error('Git clone failed. Check repo URL, branch or private token. '+result.err);
}
async function provisionWebsite(payload,ctx){
  const site=normalizeSiteName(payload.siteName);
  const repoUrl=normalizeGithubUrl(payload.repoUrl);
  const branch=payload.branch||'main';
  const engine=payload.engine||'docker';
  const base=path.join(SITES_DIR,site);
  const sourceDir=path.join(base,'source');
  ctx.step('Validate input');
  if(engine==='cyberpanel' && !payload.domain) throw new Error('CyberPanel mode requires a real domain');
  ctx.step('Clone GitHub/template');
  await cloneSource({repoUrl,branch,token:payload.githubToken,sourceDir,log:ctx.log});
  ctx.step('Detect runtime');
  const rt=runtime.detect(sourceDir,payload.runtime||'auto');
  let dbReq=payload.database&&payload.database.mode?payload.database:databaseDefaultForRuntime(rt);
  let env=Object.assign({},payload.env||{});
  let dbInfo=null;
  if(dbReq.mode==='auto'){
    ctx.step('Create matched database');
    dbInfo=await database.createAutoDatabase(site,dbReq.type||'mysql',ctx);
    Object.assign(env,database.buildEnvForDatabase(dbInfo));
  } else if(dbReq.mode==='existing') {
    ctx.step('Attach existing database');
    const all=db.read('databases.json',[]); dbInfo=all.find(x=>x.id===dbReq.databaseId);
    if(!dbInfo) throw new Error('Selected database not found');
  } else ctx.step('No database selected');
  fs.writeFileSync(path.join(base,'.env'),buildEnvFile(env));
  fs.writeFileSync(path.join(sourceDir,'.env'),buildEnvFile(env));
  let result;
  if(engine==='cyberpanel'){
    ctx.step('Provision through CyberPanel/OpenLiteSpeed');
    const cp=await cyberpanel.createWebsite({domain:payload.domain,php:payload.phpVersion||'8.2',owner:payload.cyberOwner||'admin'},ctx.log);
    ctx.step('Deploy GitHub source to CyberPanel document root');
    await cyberpanel.cloneToDocroot({repoUrl,branch,documentRoot:cp.documentRoot,token:payload.githubToken},ctx.log);
    fs.writeFileSync(path.join(cp.documentRoot,'.env'),buildEnvFile(env));
    if(payload.issueSSL) { ctx.step('Request SSL in CyberPanel'); await cyberpanel.issueSSL(payload.domain,ctx.log); }
    result={engine:'cyberpanel',documentRoot:cp.documentRoot,cyberpanel:cp};
  } else {
    ctx.step('Build and run Docker runtime');
    const ports=db.read('sites.json',[]).map(s=>s.port).filter(Boolean); let port=4100; while(ports.includes(port)) port++;
    result=await docker.buildAndRun({site,sourceDir,runtime:rt,port,env,logger:ctx.log});
    if(payload.domain){ ctx.step('Create domain reverse proxy'); await nginx.createProxy({domain:payload.domain,port,site}); }
  }
  ctx.step('Save website metadata');
  const siteRow={name:site,displayName:payload.displayName||site,engine,runtime:rt,domain:payload.domain||'',repoUrl,branch,status:'running',lifecycle:'production',databaseId:dbInfo&&dbInfo.id,...result,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
  db.upsertArray('sites.json',siteRow,'name');
  const deployment={id:'dep_'+Date.now()+'_'+crypto.randomBytes(3).toString('hex'),site,engine,runtime:rt,repoUrl,branch,status:'success',jobId:ctx.job.id,databaseId:dbInfo&&dbInfo.id,createdAt:new Date().toISOString()};
  db.upsertArray('deployments.json',deployment,'id');
  audit.log('website.provisioned',{site,engine,runtime:rt,domain:payload.domain,databaseId:dbInfo&&dbInfo.id});
  return {site:siteRow,deployment,database:dbInfo&&{id:dbInfo.id,name:dbInfo.name,type:dbInfo.type,status:dbInfo.status}};
}
module.exports={provisionWebsite,normalizeSiteName,normalizeGithubUrl,databaseDefaultForRuntime};
