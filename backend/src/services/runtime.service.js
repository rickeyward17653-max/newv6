const fs=require('fs'); const path=require('path');
function detect(dir, selected='auto'){
 if(selected && selected!=='auto') return selected;
 if(fs.existsSync(path.join(dir,'wp-config.php')) || fs.existsSync(path.join(dir,'wp-content'))) return 'wordpress';
 if(fs.existsSync(path.join(dir,'artisan')) && fs.existsSync(path.join(dir,'composer.json'))) return 'laravel';
 if(fs.existsSync(path.join(dir,'next.config.js'))) return 'nextjs';
 if(fs.existsSync(path.join(dir,'Dockerfile'))) return 'custom';
 if(fs.existsSync(path.join(dir,'package.json'))){ try{ const p=JSON.parse(fs.readFileSync(path.join(dir,'package.json'),'utf8')); if(p.scripts&&p.scripts.build) return 'node-build'; if(p.scripts&&p.scripts.start) return 'node'; }catch{} return 'node'; }
 if(fs.existsSync(path.join(dir,'index.html'))) return 'static';
 return 'static';
}
function defaultDb(runtime){ return ['laravel','wordpress','woocommerce'].includes(runtime)?{mode:'auto',type:'mysql'}:{mode:'none',type:'none'}; }
module.exports={detect,defaultDb};
