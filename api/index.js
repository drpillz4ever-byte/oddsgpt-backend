// OddsGPT NG — V193 POST-PAYMENT + EXPIRY + UPGRADE SYSTEM — Complete Backend with SAFE auto + AI allowance enforcement
// Preserves all working routes, enforces subscription rules, AI limits, payment verification

// V200 BUSINESS RULES - Exact spec
// FREE: 1 shared slip, 1.50-2.00, no AI
// BANGER: 1 slip/day, max 20 picks, 1.00-100.00, no AI
// QUICK WIN: 2 slips/day, 1 SAFE 2.00-3.00 + 1 1.00-100.00, max 10/slip, no AI
// DAILY HUSTLE: 3 slips/day, 1 SAFE 2-3 + 2 1-100, max 15/slip, 1 AI/day
// TRY AM: 3 slips/day, 1 SAFE + 2, max 20/slip, 2 AI/day
// SHARP GUY: 5 slips/day, 1 SAFE + 4, max 30/slip, 5 AI/day
// BABA NLA: 10 slips/day, 1 SAFE + 9, max 50/slip, unlimited AI with abuse protection
// SAFE: max 7 selections, counts toward daily allowance
const PLANS = {
  FREE: { price: 0, days: 1, total: 1, perDay: 1, max: 1, maxSafe: 0, hasSAFE: false, ai: 0, label: "FREE", oddsMin: 1.50, oddsMax: 2.00, safeOddsMin: null, safeOddsMax: null },
  BANGER: { price: 100, days: 1, total: 1, perDay: 1, max: 20, maxSafe: 0, hasSAFE: false, ai: 0, label: "BANGER", oddsMin: 1.00, oddsMax: 100.00, display: "ONE BANGER BET — BIG ODDS OPPORTUNITY" },
  QUICK: { price: 200, days: 1, total: 2, perDay: 2, max: 10, maxSafe: 7, hasSAFE: true, ai: 0, label: "QUICK WIN", oddsMin: 1.00, oddsMax: 100.00, safeOddsMin: 2.00, safeOddsMax: 3.00 },
  "QUICK WIN": { price: 200, days: 1, total: 2, perDay: 2, max: 10, maxSafe: 7, hasSAFE: true, ai: 0, label: "QUICK WIN", oddsMin: 1.00, oddsMax: 100.00, safeOddsMin: 2.00, safeOddsMax: 3.00 },
  DAILY: { price: 300, days: 1, total: 3, perDay: 3, max: 15, maxSafe: 7, hasSAFE: true, ai: 1, label: "DAILY HUSTLE", oddsMin: 1.00, oddsMax: 100.00, safeOddsMin: 2.00, safeOddsMax: 3.00 },
  "DAILY HUSTLE": { price: 300, days: 1, total: 3, perDay: 3, max: 15, maxSafe: 7, hasSAFE: true, ai: 1, label: "DAILY HUSTLE", oddsMin: 1.00, oddsMax: 100.00, safeOddsMin: 2.00, safeOddsMax: 3.00 },
  TRY_AM: { price: 500, days: 3, total: 9, perDay: 3, max: 20, maxSafe: 7, hasSAFE: true, ai: 2, label: "TRY AM", oddsMin: 1.00, oddsMax: 100.00, safeOddsMin: 2.00, safeOddsMax: 3.00 },
  "TRY AM": { price: 500, days: 3, total: 9, perDay: 3, max: 20, maxSafe: 7, hasSAFE: true, ai: 2, label: "TRY AM", oddsMin: 1.00, oddsMax: 100.00, safeOddsMin: 2.00, safeOddsMax: 3.00 },
  SHARP: { price: 2000, days: 7, total: 35, perDay: 5, max: 30, maxSafe: 7, hasSAFE: true, ai: 5, label: "SHARP GUY", oddsMin: 1.00, oddsMax: 100.00, safeOddsMin: 2.00, safeOddsMax: 3.00 },
  "SHARP GUY": { price: 2000, days: 7, total: 35, perDay: 5, max: 30, maxSafe: 7, hasSAFE: true, ai: 5, label: "SHARP GUY", oddsMin: 1.00, oddsMax: 100.00, safeOddsMin: 2.00, safeOddsMax: 3.00 },
  BABA: { price: 5000, days: 30, total: 300, perDay: 10, max: 50, maxSafe: 7, hasSAFE: true, ai: -1, label: "BABA NLA", oddsMin: 1.00, oddsMax: 100.00, safeOddsMin: 2.00, safeOddsMax: 3.00, aiAbuseLimit: 50 },
  "BABA NLA": { price: 5000, days: 30, total: 300, perDay: 10, max: 50, maxSafe: 7, hasSAFE: true, ai: -1, label: "BABA NLA", oddsMin: 1.00, oddsMax: 100.00, safeOddsMin: 2.00, safeOddsMax: 3.00, aiAbuseLimit: 50 },
};

function normalizePlanKey(raw){
  if(!raw) return "FREE";
  let s = String(raw).trim().toUpperCase().replace(/[^A-Z0-9 ]/g,"").replace(/\s+/g," ").trim();
  if(s==="FREE") return "FREE";
  if(s==="BANGER") return "BANGER";
  if(s==="QUICK"||s==="QUICK WIN") return "QUICK WIN";
  if(s==="DAILY"||s==="DAILY HUSTLE") return "DAILY HUSTLE";
  if(s==="TRY AM"||s==="TRY_AM"||s==="TRYAM") return "TRY AM";
  if(s==="SHARP"||s==="SHARP GUY") return "SHARP GUY";
  if(s==="BABA"||s==="BABA NLA"||s==="BABANLA") return "BABA NLA";
  return s;
}

function watToday(){
  try{
    const parts = new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Africa/Lagos'}).formatToParts(new Date());
    const y = parts.find(p=>p.type==='year').value;
    const m = parts.find(p=>p.type==='month').value;
    const d = parts.find(p=>p.type==='day').value;
    return `${y}-${m}-${d}`;
  }catch(e){
    const now = new Date();
    return now.toISOString().slice(0,10);
  }
}
function watDatePlus(offset){
  try{
    const base = new Date(watToday()+'T00:00:00+01:00');
    base.setDate(base.getDate()+offset);
    const parts = new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Africa/Lagos'}).formatToParts(base);
    const y = parts.find(p=>p.type==='year').value;
    const m = parts.find(p=>p.type==='month').value;
    const d = parts.find(p=>p.type==='day').value;
    return `${y}-${m}-${d}`;
  }catch(e){
    const d = new Date(); d.setDate(d.getDate()+offset);
    return d.toISOString().slice(0,10);
  }
}
function genTxnId14(){
  try{
    const parts = new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZone:'Africa/Lagos'}).formatToParts(new Date());
    const y = parts.find(p=>p.type==='year').value;
    const mo = parts.find(p=>p.type==='month').value;
    const da = parts.find(p=>p.type==='day').value;
    const h = parts.find(p=>p.type==='hour').value;
    const mi = parts.find(p=>p.type==='minute').value;
    const s = parts.find(p=>p.type==='second').value;
    return `${y}${mo}${da}${h}${mi}${s}`;
  }catch(e){
    const d=new Date();
    const pad=n=>String(n).padStart(2,'0');
    return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  }
}
function genPayId(){
  const d=new Date();
  const ymd=`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
  return `PAY-${ymd}-${Math.random().toString(36).slice(2,8).toUpperCase()}`;
}

async function supaFetch(path, opts={}){
  if(!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY){
    return {ok:false, error:'Supabase not configured', status:500, data:null};
  }
  try{
    const url = `${process.env.SUPABASE_URL}/rest/v1/${path}`;
    const r = await fetch(url, {
      method: opts.method||'GET',
      headers:{
        apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: 'Bearer '+process.env.SUPABASE_SERVICE_ROLE_KEY,
        'Content-Type':'application/json',
        ...(opts.headers||{}),
        ...(opts.method && opts.method!=='GET' ? {Prefer:'return=representation'} : {}),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const text = await r.text();
    let json=null; try{ json=text?JSON.parse(text):null; }catch(e){ json=text; }
    if(!r.ok) return {ok:false, error:(json&&json.message)||text||`Supabase error ${r.status}`, status:r.status, data:json};
    return {ok:true, status:r.status, data:json};
  }catch(e){ return {ok:false, error:e.message||'Network error', status:0, data:null}; }
}
async function supaGetDetailed(path){ return await supaFetch(path,{method:'GET'}); }
async function supaGet(path){ const res=await supaFetch(path,{method:'GET'}); return res.ok?res.data:null; }
async function supaPost(path, body){ const res=await supaFetch(path,{method:'POST', body}); return res.ok?res.data:null; }
async function supaPatch(path, body){ const res=await supaFetch(path,{method:'PATCH', body}); return res.ok?res.data:null; }
async function supaRpc(fn, args){ return await supaFetch(`rpc/${fn}`, {method:'POST', body:args}); }
async function reserveAIRequest(email, dateStr, planLabel, limit, requestId){
  const r=await supaRpc('oddsgpt_reserve_ai_request',{p_email:email,p_date:dateStr,p_plan:planLabel,p_limit:limit,p_request_id:requestId});
  if(!r.ok) throw new Error('AI quota database error: '+r.error);
  return Array.isArray(r.data)?r.data[0]:r.data;
}
async function releaseAIRequest(email, dateStr, requestId){
  const r=await supaRpc('oddsgpt_release_ai_request',{p_email:email,p_date:dateStr,p_request_id:requestId});
  if(!r.ok) console.error('Could not release failed AI reservation:',r.error);
}

async function getUser(req){
  try{
    const auth = (req.headers && (req.headers.authorization || req.headers.Authorization)) || '';
    const token = auth.replace('Bearer ','').trim();
    if(!token) return null;
    if(!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) return null;
    const r = await fetch(process.env.SUPABASE_URL+'/auth/v1/user',{method:'GET', headers:{apikey:process.env.SUPABASE_ANON_KEY, Authorization:'Bearer '+token}});
    if(!r.ok) return null;
    const j=await r.json();
    if(!j||!j.email) return null;
    return {email:j.email.toLowerCase(), id:j.id, user_id:j.id};
  }catch(e){ return null; }
}
function isAdminUser(user){
  if(!user||!user.email) return false;
  const list=(process.env.ADMIN_EMAILS||'drpillz4ever@gmail.com').split(',').map(s=>s.trim().toLowerCase());
  return list.includes(user.email.toLowerCase());
}
function parseDailySlipGames(raw){
  if(raw==null) return null;
  let g=raw;
  if(typeof g==='string'){ try{ g=JSON.parse(g); }catch(e){ return null; } }
  if(g && typeof g==='object' && !Array.isArray(g) && g.games){ g=g.games; if(typeof g==='string'){ try{ g=JSON.parse(g);}catch(e){ return null; } } }
  if(Array.isArray(g)) return g;
  if(g && typeof g==='object') return [g];
  return null;
}
function isYouthOrWomenLeague(name){
  if(!name) return false;
  const s=String(name).toLowerCase();
  const banned=['u19','u21','u23','u-19','u-21','u-23','reserve','b team','b-team','academy','youth','women','womens','ladies','female','cup women'];
  return banned.some(k=>s.includes(k));
}
function isFixtureValid(fx){
  if(!fx) return false;
  if(fx.status && ['canceled','cancelled','postponed','abandoned','suspended'].includes(String(fx.status).toLowerCase())) return false;
  if(isYouthOrWomenLeague(fx.league||fx.competition||fx.league_name)) return false;
  return true;
}
async function fetchPoolForDate(dateStr){
  // Try Supabase pools first
  const pools = await supaGet(`pools?date=eq.${dateStr}&select=*&limit=1`);
  if(pools && pools.length && pools[0].candidates){
    let cand=pools[0].candidates;
    if(typeof cand==='string'){ try{ cand=JSON.parse(cand);}catch(e){} }
    if(Array.isArray(cand) && cand.length) return cand;
  }
  // Try games_pool legacy
  const gp = await supaGet(`games_pool?date=eq.${dateStr}&select=*&limit=1`);
  if(gp && gp.length && gp[0].candidates){
    let cand=gp[0].candidates;
    if(typeof cand==='string'){ try{ cand=JSON.parse(cand);}catch(e){} }
    if(Array.isArray(cand) && cand.length) return cand;
  }
  // If no pool, fetch from API-Football (2 calls per day pooled)
  if(!process.env.API_FOOTBALL_KEY) return [];
  try{
    const r = await fetch(`https://v3.football.api-sports.io/fixtures?date=${dateStr}`,{headers:{'x-apisports-key':process.env.API_FOOTBALL_KEY}});
    if(!r.ok) return [];
    const j=await r.json();
    const fixtures=(j.response||[]).slice(0,30).map(f=>({
      id:f.fixture?.id,
      home:f.teams?.home?.name||'Home',
      away:f.teams?.away?.name||'Away',
      league:f.league?.name||'',
      time:f.fixture?.date||'',
      status:f.fixture?.status?.short||'NS',
      odds: null,
    }));
    return fixtures.filter(isFixtureValid);
  }catch(e){ return []; }
}
function calculateCombinedOdds(games){
  let total=1;
  for(const g of games){
    const o=parseFloat(g.odd||g.odds||1);
    if(isNaN(o)||o<=1) continue;
    total*=o;
  }
  return Math.round(total*100)/100;
}
function generateSafeSlip(candidates){
  // Target 2.00-3.00, max 7 selections, real fixtures, real odds where available, exclude invalid
  let valid = (candidates||[]).filter(isFixtureValid).filter(g=> !isYouthOrWomenLeague(g.league));
  if(!valid.length) return null;
  let selected=[];
  let combined=1;
  for(const g of valid){
    if(selected.length>=7) break;
    const odd = parseFloat(g.odd||g.odds);
    if(!Number.isFinite(odd)) continue;
    if(odd<1.2 || odd>2.0) continue;
    const newCombined = combined*odd;
    if(newCombined>3.00) continue;
    selected.push({...g, odd: Math.round(odd*100)/100, market: g.market||'Home Win / Over 1.5 / Double Chance - evidence based'});
    combined=newCombined;
    if(combined>=2.00 && combined<=3.00 && selected.length>=1) break;
  }
  if(!selected.length) return null;
  combined = calculateCombinedOdds(selected);
  if(combined<2.00 || combined>3.00){
    const single = valid.find(g=>{ const o=parseFloat(g.odd||1.5); return o>=2.0 && o<=3.0; });
    if(single){
      selected=[{...single, odd: parseFloat(single.odd||2.2)}];
      combined=parseFloat(single.odd||2.2);
    } else {
      return null;
    }
  }
  return {games:selected, combined: Math.round(combined*100)/100, bookmaker:'SportyBet / 1xBet - real odds where available'};
}
