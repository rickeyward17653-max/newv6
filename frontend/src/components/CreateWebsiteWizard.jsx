import React,{useState} from 'react';
const RUNTIMES=['auto','static','react-vite','node','node-build','nextjs','laravel','wordpress','woocommerce','custom'];
export default function CreateWebsiteWizard({api,onJob}){
 const [form,setForm]=useState({siteName:'',repoUrl:'',branch:'main',runtime:'auto',engine:'docker',domain:'',database:{mode:'auto',type:'mysql'},envText:''});
 const update=(k,v)=>setForm(f=>({...f,[k]:v}));
 const dbUpdate=(k,v)=>setForm(f=>({...f,database:{...f.database,[k]:v}}));
 function parseEnv(txt){ const out={}; for(const line of (txt||'').split(/\r?\n/)){ const m=line.match(/^([A-Z0-9_]+)=(.*)$/); if(m) out[m[1]]=m[2]; } return out; }
 async function submit(e){ e.preventDefault(); const body={...form,env:parseEnv(form.envText)}; const r=await api('/sites/create',{method:'POST',body}); if(r.ok) onJob&&onJob(r.job); else alert(r.error||'Create failed'); }
 return <form className="wizard" onSubmit={submit}>
   <h2>Create Website A-Z</h2>
   <label>Site name<input required value={form.siteName} onChange={e=>update('siteName',e.target.value)} placeholder="my-shop"/></label>
   <label>GitHub template/source URL<input required value={form.repoUrl} onChange={e=>update('repoUrl',e.target.value)} placeholder="https://github.com/user/template.git"/></label>
   <label>Branch<input value={form.branch} onChange={e=>update('branch',e.target.value)} /></label>
   <label>Runtime<select value={form.runtime} onChange={e=>update('runtime',e.target.value)}>{RUNTIMES.map(x=><option key={x}>{x}</option>)}</select></label>
   <label>Deploy engine<select value={form.engine} onChange={e=>update('engine',e.target.value)}><option value="docker">Multi Panel Docker</option><option value="cyberpanel">CyberPanel / OpenLiteSpeed</option></select></label>
   <label>Domain<input value={form.domain} onChange={e=>update('domain',e.target.value)} placeholder="example.com - required for CyberPanel"/></label>
   <label>Database mode<select value={form.database.mode} onChange={e=>dbUpdate('mode',e.target.value)}><option value="auto">Auto create matched database</option><option value="none">No database</option><option value="existing">Use existing</option></select></label>
   <label>Database type<select value={form.database.type} onChange={e=>dbUpdate('type',e.target.value)}><option value="mysql">MySQL/MariaDB</option><option value="postgres">PostgreSQL</option></select></label>
   <label>Environment variables<textarea value={form.envText} onChange={e=>update('envText',e.target.value)} placeholder={'APP_ENV=production\nCUSTOM_KEY=value'} /></label>
   <button>Create Website</button>
 </form>
}
