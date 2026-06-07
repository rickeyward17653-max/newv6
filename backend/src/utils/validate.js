function siteName(v){ return typeof v==='string' && /^[a-z0-9][a-z0-9-]{1,60}$/.test(v); }
function githubUrl(v){ return typeof v==='string' && /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(\.git)?$/.test(v); }
function domain(v){ return !v || /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(v); }
function runtime(v){ return ['auto','static','node','node-build','nextjs','laravel','wordpress','woocommerce','custom'].includes(v||'auto'); }
function engine(v){ return ['docker','cyberpanel'].includes(v||'docker'); }
module.exports={siteName,githubUrl,domain,runtime,engine};
