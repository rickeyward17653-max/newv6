const express=require('express'); const jobs=require('../services/job.service'); const {requireAuth}=require('../middleware/auth'); const router=express.Router(); router.use(requireAuth);
router.get('/',(req,res)=>res.json({ok:true,jobs:jobs.all()}));
router.get('/:id',(req,res)=>res.json({ok:true,job:jobs.all().find(j=>j.id===req.params.id)}));
router.get('/:id/logs',(req,res)=>res.type('text/plain').send(jobs.readLog(req.params.id)));
module.exports=router;
