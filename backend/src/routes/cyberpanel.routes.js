const express=require('express'); const cyber=require('../services/cyberpanel.service'); const {requireAuth}=require('../middleware/auth'); const {sh}=require('../utils/shell'); const router=express.Router(); router.use(requireAuth);
router.get('/status',async(req,res)=>res.json({ok:true,cyberpanel:await cyber.status()}));
router.post('/restart',async(req,res)=>{ await sh('systemctl restart lscpd lsws 2>/dev/null || true'); res.json({ok:true,cyberpanel:await cyber.status()}); });
router.post('/repair',async(req,res)=>{ await sh('ufw allow 8090/tcp || true; systemctl restart lscpd 2>/dev/null || true; systemctl restart lsws 2>/dev/null || true'); res.json({ok:true,cyberpanel:await cyber.status()}); });
router.get('/logs',async(req,res)=>{ const r=await sh('journalctl -u lscpd -u lsws -n 120 --no-pager 2>/dev/null || true'); res.type('text/plain').send(r.out+r.err); });
module.exports=router;
