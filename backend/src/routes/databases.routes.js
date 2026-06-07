const express=require('express'); const db=require('../utils/jsonDb'); const database=require('../services/database.service'); const {requireAuth}=require('../middleware/auth'); const router=express.Router(); router.use(requireAuth);
router.get('/',(req,res)=>res.json({ok:true,databases:db.read('databases.json',[])}));
router.post('/auto',async(req,res)=>{ const d=await database.createAutoDatabase(req.body.siteName,req.body.type||'mysql'); res.json({ok:true,database:{...d,password:undefined,databaseUrl:undefined}}); });
module.exports=router;
