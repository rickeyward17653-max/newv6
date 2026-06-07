const express=require('express'); const bcrypt=require('bcryptjs'); const rateLimit=require('express-rate-limit'); const db=require('../utils/jsonDb'); const audit=require('../services/audit.service'); const router=express.Router();
const limiter=rateLimit({windowMs:10*60*1000,limit:8,standardHeaders:true,legacyHeaders:false});
router.post('/login',limiter,(req,res)=>{ const {username,password}=req.body||{}; const users=db.read('users.json',[]); const u=users.find(x=>x.username===username); if(!u||!bcrypt.compareSync(password||'',u.passwordHash||'')){ audit.log('login.fail',{username,ip:req.ip}); return res.status(401).json({ok:false,error:'Invalid login'}); } req.session.user={username:u.username,role:u.role||'Owner'}; audit.log('login.success',{username,ip:req.ip}); res.json({ok:true,user:req.session.user}); });
router.post('/logout',(req,res)=>req.session.destroy(()=>res.json({ok:true})));
router.get('/me',(req,res)=>res.json({ok:true,user:req.session.user||null}));
module.exports=router;
