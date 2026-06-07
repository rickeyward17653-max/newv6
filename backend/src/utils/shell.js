const { spawn } = require('child_process');
function run(cmd,args=[],opts={}){ return new Promise((resolve)=>{ const child=spawn(cmd,args,{shell:false,...opts}); let out=''; let err=''; child.stdout&&child.stdout.on('data',d=>{out+=d.toString(); opts.onData&&opts.onData(d.toString());}); child.stderr&&child.stderr.on('data',d=>{err+=d.toString(); opts.onData&&opts.onData(d.toString());}); child.on('close',code=>resolve({code,out,err,ok:code===0})); child.on('error',e=>resolve({code:1,out,err:String(e),ok:false})); }); }
function sh(command,opts={}){ return run('bash',['-lc',command],opts); }
module.exports={run,sh};
