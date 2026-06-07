const express=require('express'); const db=require('../utils/jsonDb'); const deploy=require('../services/deploy.service'); const v=require('../utils/validate'); const {requireAuth}=require('../middleware/auth'); const router=express.Router();
router.use(requireAuth);
router.get('/',(req,res)=>res.json({ok:true,sites:db.read('sites.json',[])}));
router.post('/create',async(req,res)=>{ const p=req.body||{}; if(!v.siteName(p.siteName)) return res.status(400).json({ok:false,error:'Invalid site name. Use lowercase numbers dash.'}); if(!v.githubUrl(p.repoUrl)) return res.status(400).json({ok:false,error:'Invalid GitHub URL'}); if(!v.engine(p.engine)) return res.status(400).json({ok:false,error:'Invalid engine'}); if(!v.runtime(p.runtime||'auto')) return res.status(400).json({ok:false,error:'Invalid runtime'}); if(!v.domain(p.domain||'')) return res.status(400).json({ok:false,error:'Invalid domain'}); const job=await deploy.createWebsiteJob(p); res.json({ok:true,job}); });
router.get('/:name',(req,res)=>res.json({ok:true,site:db.read('sites.json',[]).find(s=>s.name===req.params.name)}));
module.exports=router;
