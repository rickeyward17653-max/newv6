const express=require('express');
const router=express.Router();
const jobs=require('../services/job.service');
const provisioner=require('../services/websiteProvisioner.service');
router.post('/create-website-a-z', async(req,res,next)=>{
  try{
    const job=jobs.create('create_website','Create website '+req.body.siteName,req.body);
    setImmediate(()=>jobs.runJob(job,ctx=>provisioner.provisionWebsite(req.body,ctx)).catch(()=>{}));
    res.json({ok:true,job});
  }catch(e){next(e)}
});
module.exports=router;
