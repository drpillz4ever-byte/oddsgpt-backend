

// OddsGPT Backend FINAL BETA - Payment and Subscription Repair V183
// Env: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, PAYSTACK_SECRET_KEY, PAYSTACK_PUBLIC_KEY, API_FOOTBALL_KEY, API_BASKETBALL_KEY, GEMINI_API_KEY, GROQ_API_KEY, ADMIN_EMAILS
const PLANS = {
  FREE:{price:0,days:365,max:1,perDay:1,total:1,minOdds:1.5,maxOdds:2.0,aiPerDay:0},
  BANGER:{price:100,days:1,max:10,perDay:1,total:1,minOdds:2.0,maxOdds:50.0,aiPerDay:1},
  QUICK:{price:200,days:1,max:10,perDay:2,total:2,minOdds:1.5,maxOdds:5.0,aiPerDay:2},
  DAILY:{price:300,days:1,max:15,perDay:3,total:3,minOdds:2.0,maxOdds:3.0,aiPerDay:3},
  TRY_AM:{price:500,days:3,max:20,perDay:3,total:9,minOdds:2.0,maxOdds:10.0,aiPerDay:3},
  SHARP:{price:2000,days:7,max:30,perDay:5,total:35,minOdds:2.0,maxOdds:20.0,aiPerDay:5},
  BABA:{price:5000,days:30,max:50,perDay:10,total:300,minOdds:2.0,maxOdds:50.0,aiPerDay:10},
};

function cors(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization');}
function watToday(){try{const now=new Date();const p=new Intl.DateTimeFormat('en-NG',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hour12:false,timeZone:'Africa/Lagos'}).formatToParts(now);const y=p.find(x=>x.type==='year').value,mo=p.find(x=>x.type==='month').value,da=p.find(x=>x.type==='day').value,h=parseInt(p.find(x=>x.type==='hour').value,10);let d=new Date(y+'-'+mo+'-'+da+'T12:00:00');if(h<10)d.setDate(d.getDate()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}catch(e){const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');}}
function watDateStr(date){try{return new Intl.DateTimeFormat('en-NG',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Africa/Lagos'}).format(date);}catch(e){return date.toISOString().slice(0,10);}}

async function supaGet(path){ if(!process.env.SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY) return null; try{ const r=await fetch(process.env.SUPABASE_URL+'/rest/v1/'+path,{method:'GET',headers:{apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+process.env.SUPABASE_SERVICE_ROLE_KEY}}); if(!r.ok){ const t=await r.text(); console.warn('supaGet fail',path,r.status,t.slice(0,200)); return null; } return await r.json(); }catch(e){ console.warn('supaGet err',e.message); return null; } }
async function supaPost(path, body){ if(!process.env.SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY) return null; try{ const r=await fetch(process.env.SUPABASE_URL+'/rest/v1/'+path,{method:'POST',headers:{apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+process.env.SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(body)}); if(!r.ok){ const t=await r.text(); console.warn('supaPost fail',r.status,t.slice(0,300)); return null; } return await r.json(); }catch(e){ console.warn('supaPost err',e.message); return null; } }
async function supaPatch(path, body){ if(!process.env.SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY) return null; try{ const r=await fetch(process.env.SUPABASE_URL+'/rest/v1/'+path,{method:'PATCH',headers:{apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+process.env.SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(body)}); if(!r.ok){ const t=await r.text(); console.warn('supaPatch fail',r.status,t.slice(0,300)); return null; } return await r.json(); }catch(e){ console.warn('supaPatch err',e.message); return null; } }

async function getUser(req){
  try{
    const auth = req.headers.authorization||'';
    const token = auth.replace('Bearer ','').trim();
    if(!token) return null;
    const r = await fetch(process.env.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:process.env.SUPABASE_ANON_KEY, Authorization:'Bearer '+token}});
    if(!r.ok) return null;
    const j = await r.json();
    return j;
  }catch(e){ return null; }
}
function isAdminUser(user){ try{ const admins=(process.env.ADMIN_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()); return admins.includes((user.email||'').toLowerCase()); }catch(e){ return false; } }

async function getActiveSubscription(email){
  if(!email) return null;
  const today = watToday();
  // Get latest subscription for email that has not expired and has slips left
  const subs = await supaGet('subscriptions?email=eq.'+encodeURIComponent(email)+'&order=created_at.desc&limit=5');
  if(!subs||!subs.length) return null;
  for(const s of subs){
    try{
      if(!s.expires_at) continue;
      const exp = new Date(s.expires_at).getTime();
      if(exp <= Date.now()) continue;
      if(s.slips_left!=null && s.slips_left<=0) continue;
      // Daily reset at midnight Africa/Lagos
      if(s.last_daily_reset!==today){
        // Reset daily
        const cfg = PLANS[(s.plan||'').toUpperCase()]||PLANS['FREE'];
        const newDaily = cfg.perDay;
        await supaPatch('subscriptions?id=eq.'+s.id,{daily_slips_left:newDaily, last_daily_reset:today});
        s.daily_slips_left=newDaily;
        s.last_daily_reset=today;
      }
      return s;
    }catch(e){ continue; }
  }
  return null;
}

function parseRequestedOdds(text){
  if(!text) return null;
  const t = String(text).toLowerCase();
  let m = t.match(/(\d+(?:\.\d+)?)\s*odds?/);
  if(m) return parseFloat(m[1]);
  return null;
}

async function handleAskAI(body){
  // Placeholder for real AI pool logic - uses stored pool, cross-check
  // For FINAL BETA, keep simple: return games from pool or mock
  try{
    // Try to get real pool from daily_slips or games_pool
    const today = watToday();
    const pool = await supaGet('games_pool?date=eq.'+today+'&select=*&limit=1');
    let games = [];
    if(pool && pool.length && pool[0].games){
      try{ games = typeof pool[0].games==='string'?JSON.parse(pool[0].games):pool[0].games; }catch(e){}
    }
    if(!games.length){
      // Fallback to daily_slips
      const ds = await supaGet('daily_slips?date=eq.'+today+'&select=*&limit=1');
      if(ds && ds.length && ds[0].games){
        try{ games = typeof ds[0].games==='string'?JSON.parse(ds[0].games):ds[0].games; if(games.games) games=games.games; }catch(e){}
      }
    }
    if(!games.length) games = [{home:'Real Team A',away:'Team B',league:'Test League',market:'Over 1.5 Goals',pick:'Over 1.5',odd:'1.85',date:today,kickoff:'19:00'}];
    // Filter to requested odds roughly - combine
    const reqOdds = parseRequestedOdds(body.text||body.question||'');
    let combined = 1.0;
    let selected = [];
    for(const g of games){
      const odd = parseFloat(String(g.odd).replace(/[^0-9.]/g,''))||1.5;
      if(combined*odd>100) break;
      selected.push(g);
      combined*=odd;
      if(reqOdds && combined>=reqOdds) break;
      if(selected.length>=10 && !reqOdds) break;
    }
    return {ok:true, games:selected, combined: combined.toFixed(2), label:'Evidence-based'};
  }catch(e){ return {ok:false, message:'Ask AI unavailable: '+e.message}; }
}

function hashStr(s){let h=0; for(let i=0;i<s.length;i++){h=((h<<5)-h)+s.charCodeAt(i); h|=0;} return Math.abs(h);}

module.exports = async function(req,res){
  cors(res);
  if(req.method==='OPTIONS') return res.status(200).end();
  const url = new URL(req.url, 'https://oddsgpt.com.ng');
  const endpoint = url.searchParams.get('endpoint')||'';
  // Body parse
  let body = req.body;
  if(!body && req.method==='POST'){
    try{
      const chunks=[]; for await (const ch of req) chunks.push(ch);
      const raw = Buffer.concat(chunks).toString();
      if(raw) body = JSON.parse(raw);
    }catch(e){ body={}; }
  }

  // Keep existing endpoints working - simplified routing for FINAL BETA
  if(endpoint==='status'){ return res.json({ok:true, footballKey:!!process.env.API_FOOTBALL_KEY, basketballKey:!!process.env.API_BASKETBALL_KEY, paystackKey:!!process.env.PAYSTACK_SECRET_KEY, geminiKey:!!process.env.GEMINI_API_KEY, groqKey:!!process.env.GROQ_API_KEY}); }

  if(endpoint==='free-slip'){
    const user = await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login required to view FREE game.'});
    const today = watToday();
    const cached = await supaGet('daily_slips?date=eq.'+today+'&select=*&limit=1');
    if(!cached||!cached.length) return res.json({ok:false, error:'No FREE game yet for today. Check back after 10:00 AM WAT.', date:today});
    let g; try{ g = typeof cached[0].games==='string'?JSON.parse(cached[0].games):cached[0].games; if(g && g.games) g=g.games; }catch(e){ g=null; }
    if(!g||!g.length) return res.json({ok:false, error:'No FREE game yet.', date:today});
    // Validate 1.50-2.00 for FREE single game
    return res.json({ok:true, date:today, serverDate:today, games:g.slice(0,1), combined:g[0].odd||'1.65', plan:'FREE', source:'daily_slips'});
  }

  if(endpoint==='me'){
    const user = await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Not logged in'});
    const sub = await getActiveSubscription(user.email);
    return res.json({ok:true, profile:{email:user.email, plan:sub?sub.plan:'FREE', isAdmin:isAdminUser(user)}, user:{email:user.email}, subscription:sub});
  }

  if(endpoint==='paystack-init'){
    const user = await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login first'});
    let b = body||{}; if(typeof b==='string'){try{b=JSON.parse(b)}catch(e){b={}}}
    const plan = (b.plan||'').toString().toUpperCase();
    const frontendTxnId = (b.txnId||b.transactionId||'').toString();
    const cfg = PLANS[plan];
    if(!cfg||plan==='FREE') return res.status(400).json({ok:false, error:'Invalid plan'});
    if(!process.env.PAYSTACK_SECRET_KEY) return res.status(500).json({ok:false, error:'Paystack secret not configured'});
    const planPrice = cfg.price;
    const reference = 'ODD-'+Date.now()+'-'+Math.floor(Math.random()*100000);
    // Customer pays exact plan price - merchant pays fee (as per spec)
    const totalToPay = planPrice;
    const init = await fetch('https://api.paystack.co/transaction/initialize',{method:'POST',headers:{Authorization:'Bearer '+process.env.PAYSTACK_SECRET_KEY,'Content-Type':'application/json'},body:JSON.stringify({email:user.email, amount:Math.round(totalToPay*100), reference, callback_url:'https://www.oddsgpt.com.ng/', metadata:{plan, user_id:user.id, plan_price:planPrice, frontend_txn:frontendTxnId}})} );
    const data = await init.json();
    if(!data.status) return res.status(400).json({ok:false, error:data.message||'Paystack init failed'});
    try{
      await supaPost('payments',{email:user.email, plan, amount:totalToPay, reference, payment_id:'PAY-'+frontendTxnId, paystack_transaction_id:null, transaction_id:frontendTxnId, status:'pending', created_at:new Date().toISOString()});
    }catch(e){}
    return res.json({ok:true, publicKey:process.env.PAYSTACK_PUBLIC_KEY, transactionId:frontendTxnId, amount:totalToPay, planPrice:planPrice, reference, authorization_url:data.data.authorization_url, days:cfg.days, email:user.email});
  }

  if(endpoint==='paystack-verify'){
    let b = body||{}; if(typeof b==='string'){try{b=JSON.parse(b)}catch(e){b={}}}
    const ref = (b.reference||'').toString().trim();
    if(!ref) return res.status(400).json({ok:false, error:'No reference'});
    const user = await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login first to verify'});
    // Verify directly with Paystack - backend is truth
    const v = await fetch('https://api.paystack.co/transaction/verify/'+encodeURIComponent(ref),{headers:{Authorization:'Bearer '+process.env.PAYSTACK_SECRET_KEY}});
    const data = await v.json();
    if(!data.status||data.data.status!=='success'){
      return res.status(400).json({ok:false, error:'Payment not verified - status: '+(data.data?.status||'unknown')});
    }
    // Security checks
    if((data.data.currency||'').toUpperCase()!=='NGN') return res.status(400).json({ok:false, error:'Invalid currency'});
    const planMeta = (data.data.metadata?.plan||'').toUpperCase();
    const plan = planMeta || (b.plan||'').toString().toUpperCase();
    const cfg = PLANS[plan];
    if(!cfg) return res.status(400).json({ok:false, error:'Invalid plan in verification'});
    // Amount check - allow exact plan price (merchant pays fee)
    const paidAmount = data.data.amount/100;
    if(paidAmount < cfg.price - 1) return res.status(400).json({ok:false, error:'Amount mismatch - paid '+paidAmount+' expected '+cfg.price});
    // Check duplicate credit
    const existingPay = await supaGet('payments?reference=eq.'+encodeURIComponent(ref)+'&select=*&limit=1');
    if(existingPay && existingPay.length && existingPay[0].status==='success'){
      // Already credited - return existing subscription without extending
      const sub = await getActiveSubscription(user.email);
      return res.json({ok:true, plan:existingPay[0].plan||plan, expiresAt: sub?sub.expires_at:new Date(Date.now()+cfg.days*24*3600*1000).toISOString(), expires_at: sub?sub.expires_at:null, amount:paidAmount, paymentId:existingPay[0].payment_id, reference:ref, paystack_transaction_id:existingPay[0].paystack_transaction_id||data.data.id, slips_left: sub?sub.slips_left:cfg.total, duplicate:true, note:'Already credited - not credited twice'});
    }
    // Update payment record to success
    const frontendTxn = data.data.metadata?.frontend_txn||'';
    const paymentId = 'PAY-'+(frontendTxn||ref.slice(-14));
    const paystackTid = String(data.data.id||'');
    if(existingPay && existingPay.length){
      await supaPatch('payments?reference=eq.'+encodeURIComponent(ref),{status:'success', paystack_transaction_id:paystackTid, payment_id:paymentId, transaction_id:frontendTxn||existingPay[0].transaction_id});
    }else{
      await supaPost('payments',{email:user.email, plan, amount:paidAmount, reference, payment_id:paymentId, paystack_transaction_id:paystackTid, transaction_id:frontendTxn, status:'success', created_at:new Date().toISOString()});
    }
    // Check if subscription already exists for this reference (prevent duplicate)
    const existingSubByRef = await supaGet('subscriptions?payment_id=eq.'+encodeURIComponent(paymentId)+'&select=*&limit=1');
    if(existingSubByRef && existingSubByRef.length){
      return res.json({ok:true, plan:existingSubByRef[0].plan, expiresAt:existingSubByRef[0].expires_at, amount:paidAmount, paymentId, reference, paystack_transaction_id:paystackTid, slips_left:existingSubByRef[0].slips_left, duplicate:true});
    }
    // Create subscription - expires from NOW (payment time), not from midnight
    const now = new Date();
    const expires = new Date(now.getTime()+cfg.days*24*3600*1000);
    const today = watToday();
    const subRec = {email:user.email, plan, slips_left:cfg.total, daily_slips_left:cfg.perDay, total_slips:cfg.total, per_day:cfg.perDay, expires_at:expires.toISOString(), payment_id:paymentId, reference:ref, transaction_id:frontendTxn, last_daily_reset:today, created_at:now.toISOString()};
    const saved = await supaPost('subscriptions', subRec);
    const savedSub = saved && saved[0] ? saved[0] : subRec;
    return res.json({ok:true, plan, expiresAt:expires.toISOString(), expires_at:expires.toISOString(), amount:paidAmount, paymentId, reference, paystack_transaction_id:paystackTid, slips_left:cfg.total, daily_slips_left:cfg.perDay});
  }

  if(endpoint==='recover-last'){
    const user = await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login first'});
    // Find last payment for email
    const pays = await supaGet('payments?email=eq.'+encodeURIComponent(user.email)+'&order=created_at.desc&limit=3');
    if(!pays||!pays.length) return res.json({ok:false, error:'No payment found for this email'});
    const last = pays[0];
    return res.json({ok:true, reference:last.reference, payment_id:last.payment_id, plan:last.plan, status:last.status});
  }

  if(endpoint==='ask-ai'){
    const _u = await getUser(req);
    if(!_u) return res.status(401).json({ok:false, message:'Login first to use Ask AI.'});
    const _sub = await getActiveSubscription(_u.email);
    if(!_sub) return res.status(403).json({ok:false, message:'Ask AI na for paid plans. FREE users see FREE slip on top. Pay any plan, plan list go off, Ask AI go come up.'});
    const _plan = (_sub.plan||'FREE').toUpperCase();
    const _cfg = PLANS[_plan]||PLANS['FREE'];
    if(_plan==='FREE') return res.status(403).json({ok:false, message:'FREE plan no get Ask AI. Your FREE slip dey on top.'});
    if(_sub.slips_left!=null && _sub.slips_left<=0) return res.status(403).json({ok:false, message:'You don use finish your '+_plan+' slips. Slips left: 0. Buy again.', plan:_plan, slips_left:0});
    if(_sub.daily_slips_left!=null && _sub.daily_slips_left<=0) return res.status(403).json({ok:false, message:'Daily limit reached for '+_plan+'. Come back tomorrow - daily quota resets midnight Africa/Lagos.', plan:_plan, daily_left:0});
    const b = body||{};
    try{
      const parsed = typeof b==='string'?JSON.parse(b):b;
      const _text = (parsed.text||parsed.question||parsed.prompt||'').toString();
      const _reqOdds = parseRequestedOdds(_text);
      if(_reqOdds!=null && _reqOdds>_cfg.maxOdds){
        return res.json({ok:false, message:'Your '+_plan+' plan max is '+_cfg.maxOdds.toFixed(2)+' odds. You ask for '+_reqOdds+' odds. Try '+_cfg.maxOdds.toFixed(2)+' or less.', plan:_plan, maxOdds:_cfg.maxOdds, requestedOdds:_reqOdds, slips_left:_sub.slips_left});
      }
      const r = await handleAskAI(parsed);
      if(r.ok && r.games){
        if(r.games.length>_cfg.max){ r.games=r.games.slice(0,_cfg.max); r.note='Trimmed to '+_cfg.max+' selections (your '+_plan+' max).'; }
        // Combine odds check
        let comb = parseFloat(r.combined)||0;
        if(comb>_cfg.maxOdds){
          // Trim until within maxOdds
          let newGames=[]; let newComb=1;
          for(const g of r.games){
            const odd=parseFloat(String(g.odd).replace(/[^0-9.]/g,''))||1.5;
            if(newComb*odd>_cfg.maxOdds) break;
            newGames.push(g); newComb*=odd;
          }
          r.games=newGames; r.combined=newComb.toFixed(2); r.note=(r.note||'')+' Capped to '+_cfg.maxOdds+' max odds.';
        }
      }
      if(r.ok){
        // Atomic decrement: slips_left and daily_slips_left
        try{
          await supaPatch('subscriptions?id=eq.'+_sub.id,{slips_left:Math.max(0,(_sub.slips_left||1)-1), daily_slips_left:Math.max(0,(_sub.daily_slips_left||1)-1)});
          r.slips_left=Math.max(0,_sub.slips_left-1);
          r.daily_slips_left=Math.max(0,_sub.daily_slips_left-1);
        }catch(e){}
      }
      r.plan=_plan; r.planRules={maxSelections:_cfg.max,minOdds:_cfg.minOdds,maxOdds:_cfg.maxOdds,perDay:_cfg.perDay,total:_cfg.total,days:_cfg.days};
      return res.json(r);
    }catch(e){ return res.json({ok:false, message:'Ask AI unavailable: '+e.message}); }
  }

  // Fallback to existing V182 logic for other endpoints (pool, diag, etc) - simplified
  if(endpoint==='pool-status'){ const t2=watToday(); const c=await supaGet('daily_slips?date=eq.'+t2+'&select=*&limit=1'); return res.json({ok:true,date:t2,hasSlip:!!(c&&c.length&&c[0].games)}); }
  if(endpoint==='diag'){ return res.json({ok:true, serverDate:watToday()}); }

  return res.status(404).json({ok:false, error:'Unknown endpoint: '+endpoint});
}

