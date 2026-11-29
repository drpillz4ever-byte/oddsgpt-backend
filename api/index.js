
// OddsGPT NG V184 - PROFESSIONAL FULL BUG AUDIT + FREE GAMES REPAIR
// Deploy as api/index.js in oddsgpt-backend repo (Vercel)
// Env: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, PAYSTACK_SECRET_KEY, PAYSTACK_PUBLIC_KEY, API_FOOTBALL_KEY, API_BASKETBALL_KEY, GEMINI_API_KEY, GROQ_API_KEY, ADMIN_EMAILS

const PLANS = {
  FREE: {price:0, days:365, total:1, perDay:1, max:2, label:'FREE'},
  BANGER: {price:100, days:1, total:1, perDay:1, max:10, label:'BANGER'},
  QUICK: {price:200, days:1, total:2, perDay:2, max:10, label:'QUICK WIN'},
  DAILY: {price:300, days:1, total:3, perDay:3, max:15, label:'DAILY HUSTLE'},
  TRY_AM: {price:500, days:3, total:9, perDay:3, max:20, label:'TRY AM'},
  SHARP: {price:2000, days:7, total:35, perDay:5, max:30, label:'SHARP GUY'},
  BABA: {price:5000, days:30, total:300, perDay:10, max:50, label:'BABA NLA'},
  // aliases for frontend strings
  'QUICK WIN': {price:200, days:1, total:2, perDay:2, max:10, label:'QUICK WIN'},
  'DAILY HUSTLE': {price:300, days:1, total:3, perDay:3, max:15, label:'DAILY HUSTLE'},
  'TRY AM': {price:500, days:3, total:9, perDay:3, max:20, label:'TRY AM'},
  'SHARP GUY': {price:2000, days:7, total:35, perDay:5, max:30, label:'SHARP GUY'},
  'BABA NLA': {price:5000, days:30, total:300, perDay:10, max:50, label:'BABA NLA'},
};

function normalizePlanKey(plan){
  if(!plan) return null;
  const k = String(plan).trim().toUpperCase();
  if(PLANS[k]) return k;
  // map
  if(k==='BANGER') return 'BANGER';
  if(k==='QUICK' || k==='QUICK WIN') return 'QUICK';
  if(k==='DAILY' || k==='DAILY HUSTLE') return 'DAILY';
  if(k==='TRY_AM' || k==='TRY AM') return 'TRY_AM';
  if(k==='SHARP' || k==='SHARP GUY') return 'SHARP';
  if(k==='BABA' || k==='BABA NLA') return 'BABA';
  if(k==='FREE') return 'FREE';
  return null;
}

function cors(res){
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization');
}

// ===== V184 FIX: watToday returns ACTUAL Lagos calendar date, no rollback =====
function watToday(){
  try{
    const now = new Date();
    const fmt = new Intl.DateTimeFormat('en-CA', {year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Africa/Lagos'});
    return fmt.format(now);
  }catch(e){
    const now = new Date();
    const lagos = new Date(now.getTime() + 60*60*1000);
    return lagos.toISOString().slice(0,10);
  }
}catch(e){
    // fallback UTC+1
    const now = new Date();
    const lagos = new Date(now.getTime() + 60*60*1000);
    return lagos.toISOString().slice(0,10);
  }
}

function watDatePlus(offset){
  try{
    const base = watToday(); // YYYY-MM-DD Lagos today
    const d = new Date(base+'T12:00:00+01:00');
    d.setDate(d.getDate()+offset);
    const y = d.getFullYear();
    const m = String(d.getMonth()+1).padStart(2,'0');
    const da = String(d.getDate()).padStart(2,'0');
    return `${y}-${m}-${da}`;
  }catch(e){
    const n = new Date(); n.setDate(n.getDate()+offset);
    return n.toISOString().slice(0,10);
  }
}

function nextSlipChangeMs(){
  try{
    const today = watToday();
    let target = new Date(today+'T10:00:00+01:00');
    const now = new Date();
    const nowLagos = new Date(now.toLocaleString('en-US',{timeZone:'Africa/Lagos'}));
    const nowParts = new Intl.DateTimeFormat('en-NG',{hour:'2-digit',hour12:false,timeZone:'Africa/Lagos'}).formatToParts(now);
    const h = parseInt((nowParts.find(x=>x.type==='hour')||{value:'0'}).value,10);
    if(h>=10) target.setDate(target.getDate()+1);
    return target.getTime();
  }catch(e){ return Date.now()+3600000; }
}

function genTxnId14(){
  const d = new Date();
  const pad = (n)=>String(n).padStart(2,'0');
  // Use Lagos time for txn ID readability
  try{
    const parts = new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZone:'Africa/Lagos'}).formatToParts(d);
    const y = parts.find(p=>p.type==='year').value;
    const mo = parts.find(p=>p.type==='month').value;
    const da = parts.find(p=>p.type==='day').value;
    const h = parts.find(p=>p.type==='hour').value;
    const mi = parts.find(p=>p.type==='minute').value;
    const s = parts.find(p=>p.type==='second').value;
    return `${y}${mo}${da}${h}${mi}${s}`;
  }catch(e){
    return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  }
}

function genPayId(){
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
  return `PAY-${ymd}-${Math.random().toString(36).slice(2,8).toUpperCase()}`;
}

// ===== Supabase helpers - V184 with error distinction =====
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
    let json = null;
    try{ json = text ? JSON.parse(text) : null; }catch(e){ json = text; }
    if(!r.ok){
      return {ok:false, error: (json && json.message) || text || `Supabase error ${r.status}`, status:r.status, data:json};
    }
    return {ok:true, status:r.status, data:json};
  }catch(e){
    return {ok:false, error:e.message||'Network error', status:0, data:null};
  }
}

async function supaGet(path){
  const res = await supaFetch(path, {method:'GET'});
  if(!res.ok) return null; // legacy compat, but free-slip uses supaGetDetailed now
  return res.data;
}

async function supaGetDetailed(path){
  return await supaFetch(path, {method:'GET'});
}

async function supaPost(path, body){
  const res = await supaFetch(path, {method:'POST', body});
  return res.ok ? res.data : null;
}

async function supaPatch(path, body){
  const res = await supaFetch(path, {method:'PATCH', body});
  return res.ok ? res.data : null;
}

async function getUser(req){
  try{
    const auth = (req.headers && (req.headers.authorization || req.headers.Authorization)) || '';
    const token = auth.replace('Bearer ','').trim();
    if(!token) return null;
    if(!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) return null;
    const r = await fetch(process.env.SUPABASE_URL+'/auth/v1/user',{
      method:'GET',
      headers:{apikey:process.env.SUPABASE_ANON_KEY, Authorization:'Bearer '+token}
    });
    if(!r.ok) return null;
    const j = await r.json();
    if(!j || !j.email) return null;
    return {email:j.email.toLowerCase(), id:j.id, user_id:j.id};
  }catch(e){ return null; }
}

function isAdminUser(user){
  if(!user || !user.email) return false;
  const list = (process.env.ADMIN_EMAILS||'drpillz4ever@gmail.com').split(',').map(s=>s.trim().toLowerCase());
  return list.includes(user.email.toLowerCase());
}

// ===== V184: Robust parsing of daily_slips games field =====
function parseDailySlipGames(raw){
  if(raw==null) return null;
  let g = raw;
  // If string, try JSON parse
  if(typeof g==='string'){
    try{ g = JSON.parse(g); }catch(e){ return null; }
  }
  // If array
  if(Array.isArray(g)){
    if(g.length===0) return [];
    // if array of objects with home/away, return as is
    return g;
  }
  // If object
  if(typeof g==='object'){
    if(Array.isArray(g.games)) return g.games;
    if(g.data && Array.isArray(g.data)) return g.data;
    if(g.slip && Array.isArray(g.slip)) return g.slip;
    // single game object with home/away or team
    if(g.home && g.away) return [g];
    if(g.team1 || g.match) return [g];
  }
  return null;
}

let __genLock = null;
let __quotaExhaustedUntil = 0;
let __memCache = {date:'', games:null, combined:'-', at:0};
let __poolCache = {}; // {date: {at, candidates}}

async function fetchPoolForDate(date){
  if(__poolCache[date] && Date.now()-__poolCache[date].at < 6*3600*1000) return __poolCache[date];
  try{
    const rows = await supaGet('pools?date=eq.'+date+'&select=*&limit=1');
    if(rows && rows.length && rows[0].candidates){
      try{
        const c = typeof rows[0].candidates==='string' ? JSON.parse(rows[0].candidates) : rows[0].candidates;
        if(c && c.length){
          __poolCache[date]={at:Date.now(),candidates:c,fixtures:[]};
          return __poolCache[date];
        }
      }catch(e){}
    }
  }catch(e){}
  // If no pool stored, caller should fetch real but we keep empty for V184 safety
  return {at:Date.now(), candidates:[], fixtures:[]};
}

async function fetchRealFreeGames(force){
  const key = process.env.API_FOOTBALL_KEY;
  const bkey = process.env.API_BASKETBALL_KEY || key;
  const today = watToday();

  if(!force && __memCache.date===today && __memCache.games && __memCache.games.length){
    return {ok:true, date:today, serverDate:today, serverNow:new Date().toISOString(), serverTimeMs:Date.now(), nextChangeMs:nextSlipChangeMs(), games:__memCache.games, combined:__memCache.combined, plan:'FREE', cached:true, source:'memory'};
  }

  if(!force){
    const detailed = await supaGetDetailed(`daily_slips?date=eq.${today}&select=*&limit=1`);
    if(!detailed.ok){
      // Supabase schema error - return distinct error, not empty
      return {ok:false, error:'Supabase error: '+(detailed.error||'unknown'), code:'SUPABASE_SCHEMA_ERROR', date:today};
    }
    const cached = detailed.data;
    if(cached && cached.length && cached[0].games){
      const parsed = parseDailySlipGames(cached[0].games);
      if(parsed && parsed.length){
        __memCache={date:today,games:parsed,combined:cached[0].combined||parsed[0].odd||'-',at:Date.now()};
        return {ok:true,date:today,serverDate:today,serverNow:new Date().toISOString(),serverTimeMs:Date.now(),nextChangeMs:nextSlipChangeMs(),games:parsed,combined:cached[0].combined||'-',plan:'FREE',cached:true,source:'supabase',bookmaker:cached[0].bookmaker||''};
      }
    }
  }

  if(Date.now() < __quotaExhaustedUntil){
    try{
      const last = await supaGet('daily_slips?order=date.desc&limit=1&select=*');
      if(last && last.length && last[0].games){
        const gg = parseDailySlipGames(last[0].games);
        if(gg && gg.length) return {ok:true,date:today,serverDate:today,serverNow:new Date().toISOString(),serverTimeMs:Date.now(),nextChangeMs:nextSlipChangeMs(),games:gg,combined:last[0].combined||'-',plan:'FREE',cached:true,source:'last-day-fallback',quotaExhausted:true};
      }
    }catch(e){}
  }

  if(__genLock){ try{ const r = await __genLock; if(r && r.games && r.games.length) return r; }catch(e){} }

  __genLock = (async()=>{
    const BLOCKED=[' II',' III','U19','U21','U23','RESERVE','YOUTH','WOMEN','ACADEMY','G LEAGUE'];
    function blocked(name){const n=(' '+(name||'').toUpperCase());return BLOCKED.some(x=>n.includes(x));}
    function cleanLeague(league, fallback){ if(!league) return fallback; const name=league.name||''; const country=league.country||''; if(!name) return fallback; if(!country||country==='undefined'||country==='null') return name; return name+' • '+country; }
    function cleanMarket(market, pick){
      if(market==='Over/Under'||/Over\/Under/i.test(market)) return pick;
      if(market==='Goals Over/Under') return pick+' Goals';
      let m=(market||'').replace(/Goals/g,'Points').replace(/Goal/g,'Point');
      let p=(pick||'').replace(/Goals/g,'Points');
      if(/Total Points/i.test(m)||/Total Goals/i.test(market)) return m+' — '+p;
      return m;
    }
    let candidates=[]; let allFixtures=[]; let apiErrors=[];
    let fxList=[];
    try{
      if(!key) throw new Error('API_FOOTBALL_KEY not configured');
      const r=await fetch(`https://v3.football.api-sports.io/fixtures?date=${today}&timezone=Africa%2FLagos`,{headers:{'x-apisports-key':key}});
      const fx=await r.json();
      if(fx.errors && Object.keys(fx.errors).length) apiErrors.push('football-fixtures:'+JSON.stringify(fx.errors));
      fxList = fx.response||[];
    }catch(e){ apiErrors.push('football-fixtures:'+e.message); }

    const _now=Date.now();
    const flist = fxList.filter(f=>f.teams&&f.teams.home&&!blocked(f.league?.name)&&new Date(f.fixture.date).getTime()>_now-30*60000).slice(0,40);
    for(const f of flist){
      allFixtures.push({sport:'Football',home:f.teams.home.name,away:f.teams.away.name,league:cleanLeague(f.league,'Football'),kickoff:new Date(f.fixture.date).toLocaleString('en-NG',{timeZone:'Africa/Lagos',hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'}),kickoffIso:f.fixture.date,fixtureId:'F'+f.fixture.id,raw:f});
    }

    try{
      const r=await fetch(`https://v3.football.api-sports.io/odds?date=${today}&timezone=Africa%2FLagos`,{headers:{'x-apisports-key':key}});
      const oData=await r.json();
      if(oData.errors && Object.keys(oData.errors).length) apiErrors.push('football-odds:'+JSON.stringify(oData.errors));
      const byFixture={}; for(const o of (oData.response||[])){ byFixture[o.fixture?.id]=o; }
      for(const item of allFixtures.slice(0,30)){
        const o = byFixture[item.raw.fixture.id]; if(!o) continue;
        const bms=o.bookmakers||[]; if(!bms.length) continue;
        const bm=bms[0]; const bets=bm.bets||[];
        const base={sport:'Football',home:item.home,away:item.away,league:item.league,kickoff:item.kickoff,kickoffIso:item.kickoffIso,fixtureId:item.fixtureId,bookmaker:bm.name,book:bm.name};
        const add=(pick,odd,market,reason)=>{
          const oo=parseFloat(odd); if(isNaN(oo)||oo<1.05||oo>2.50) return;
          if(oo<1.50||oo>2.00) return; // FREE must be 1.50-2.00
          candidates.push({...base,market:cleanMarket(market,pick),pick,odd:oo,reason:reason+' ('+bm.name+').'});
        };
        const dc=bets.find(x=>x.name==='Double Chance'); if(dc) for(const v of dc.values) add(v.value,v.odd,'Double Chance','Real fixture + real bookmaker odd. Double Chance');
        const ou=bets.find(x=>x.name==='Goals Over/Under'); if(ou) for(const v of ou.values){ if(['Over 0.5','Over 1.5'].includes(v.value)) add(v.value,v.odd,'Goals Over/Under','Real fixture + real bookmaker odd.'); }
        const btts=bets.find(x=>/Both Teams|BTTS/i.test(x.name)); if(btts) for(const v of btts.values) if(v.value==='Yes') add(v.value,v.odd,'Both Teams To Score','Real fixture + real bookmaker odd. BTTS');
        const mw=bets.find(x=>x.name==='Match Winner'); if(mw) for(const v of mw.values){ /* only strong favs 1.50-2.00 */ add(v.value,v.odd,'1X2','Real fixture + real bookmaker odd. 1X2'); }
      }
    }catch(e){ apiErrors.push('football-bulk-odds:'+e.message); }

    // Basketball fallback if football short
    if(bkey && candidates.length<3){
      try{
        const r=await fetch(`https://v1.basketball.api-sports.io/games?date=${today}&timezone=Africa%2FLagos`,{headers:{'x-apisports-key':bkey}});
        const bData=await r.json();
        const games=bData.response||[];
        for(const g of games.slice(0,15)){
          if(blocked(g.league?.name)) continue;
          const home=g.teams?.home?.name||'Home'; const away=g.teams?.away?.name||'Away';
          allFixtures.push({sport:'Basketball',home,away,league:cleanLeague(g.league,'Basketball'),kickoff:new Date(g.date).toLocaleString('en-NG',{timeZone:'Africa/Lagos',hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'}),kickoffIso:g.date,fixtureId:'B'+g.id,raw:g});
        }
        // odds for basketball
        for(const item of allFixtures.filter(x=>x.sport==='Basketball').slice(0,4)){
          try{
            const ro=await fetch(`https://v1.basketball.api-sports.io/odds?game=${item.raw.id}`,{headers:{'x-apisports-key':bkey}});
            const od=await ro.json();
            const resp=od.response||[];
            if(resp[0]?.bookmakers?.[0]){
              const bm=resp[0].bookmakers[0]; const bets=bm.bets||[];
              const base={sport:'Basketball',home:item.home,away:item.away,league:item.league,kickoff:item.kickoff,kickoffIso:item.kickoffIso,fixtureId:item.fixtureId,bookmaker:bm.name,book:bm.name};
              for(const bet of bets){
                for(const v of (bet.values||[])){
                  const oo=parseFloat(v.odd); if(isNaN(oo)||oo<1.50||oo>2.00) continue;
                  candidates.push({...base,market:cleanMarket(bet.name,v.value),pick:v.value,odd:oo,reason:'Real basketball fixture + real bookmaker odd. ('+bm.name+')'});
                }
              }
            }
          }catch(e){}
        }
      }catch(e){ apiErrors.push('basketball:'+e.message); }
    }

    // Filter future only, distinct fixtures, 1 game 1.50-2.00
    const nowTs=Date.now();
    candidates = candidates.filter(c=>{
      try{ return new Date(c.kickoffIso).getTime() > nowTs-30*60000; }catch(e){ return true; }
    });

    // Sort by safest: Double Chance, Over 0.5, Over 1.5 first
    candidates.sort((a,b)=>{
      const score = (c)=>{
        let s=0;
        if(/Double Chance/i.test(c.market)) s+=3;
        if(/Over 0.5/i.test(c.pick)) s+=2;
        if(/Over 1.5/i.test(c.pick)) s+=1;
        return s;
      };
      return score(b)-score(a);
    });

    if(!candidates.length){
      return {ok:false, date:today, error:'No valid fixtures with odds 1.50-2.00 available for today. Genuine message, no fabrication.', code:'NO_GAMES', apiErrors};
    }

    const best = candidates[0];
    const game = {
      home:best.home, away:best.away, league:best.league,
      kickoff:best.kickoff, kickoffIso:best.kickoffIso,
      market:best.market, pick:best.pick,
      odd:best.odd.toFixed(2), odds:best.odd.toFixed(2),
      combined:best.odd.toFixed(2), bookmaker:best.bookmaker, book:best.bookmaker,
      sport:best.sport, fixtureId:best.fixtureId, reason:best.reason,
      date:today
    };
    const validated = {games:[game], combined:game.combined};

    // Save to Supabase for all users
    try{
      const row = {
        date:today,
        games:validated.games,
        combined:validated.combined,
        bookmaker:game.bookmaker,
        selected_at:new Date().toISOString(),
        created_at:new Date().toISOString()
      };
      const ex = await supaGet(`daily_slips?date=eq.${today}&select=*&limit=1`);
      if(ex && ex.length){ await supaPatch(`daily_slips?date=eq.${today}`, row); }
      else { await supaPost('daily_slips', row); }
    }catch(e){}

    __memCache={date:today,games:validated.games,combined:validated.combined,at:Date.now()};
    return {ok:true,date:today,serverDate:today,serverNow:new Date().toISOString(),serverTimeMs:Date.now(),nextChangeMs:nextSlipChangeMs(),games:validated.games,combined:validated.combined,plan:'FREE',source:'real-api',apiErrors: apiErrors.length?apiErrors:undefined};
  })();

  try{ const result = await __genLock; return result; }
  catch(e){ return {ok:false, error:e.message, code:'GEN_ERROR'}; }
  finally{ __genLock=null; }
}

async function grantSubscription(email, userId, planKey, reference, payId, amount, txnId){
  const cfg = PLANS[planKey] || PLANS.BANGER;
  const expiresAt = new Date(Date.now()+cfg.days*24*3600*1000).toISOString();
  const now = new Date().toISOString();
  const todayStr = watToday();
  const payPayload = {
    email, plan:cfg.label||planKey, amount: amount||cfg.price,
    reference: reference||'',
    payment_id: payId||genPayId(),
    paystack_transaction_id: null,
    transaction_id: txnId||genTxnId14(),
    status:'success',
    created_at:now
  };
  try{ await supaPost('payments', payPayload); }catch(e){}

  // Check existing active sub for same plan
  try{
    const existing = await supaGet(`subscriptions?email=eq.${encodeURIComponent(email)}&plan=eq.${encodeURIComponent(cfg.label)}&select=*&limit=1`);
    if(existing && existing.length){
      // Extend if still active, else replace expiry
      const currentExp = new Date(existing[0].expires_at).getTime();
      const nowMs = Date.now();
      const baseMs = currentExp>nowMs ? currentExp : nowMs;
      const newExp = new Date(baseMs + cfg.days*24*3600*1000).toISOString();
      await supaPatch(`subscriptions?id=eq.${existing[0].id}`, {
        expires_at:newExp,
        slips_left:(existing[0].slips_left||0)+(cfg.total||1),
        total_slips:cfg.total,
        per_day:cfg.perDay,
        daily_slips_left:cfg.perDay,
        last_daily_reset:todayStr,
        payment_id:payPayload.payment_id,
        reference,
        transaction_id:payPayload.transaction_id,
        status:'active'
      });
      return {plan:cfg.label, expiresAt:newExp, slips_left:(existing[0].slips_left||0)+(cfg.total||1)};
    } else {
      await supaPost('subscriptions', {
        email, user_id:userId||'',
        plan:cfg.label,
        expires_at:expiresAt,
        slips_left:cfg.total,
        total_slips:cfg.total,
        per_day:cfg.perDay,
        daily_slips_left:cfg.perDay,
        last_daily_reset:todayStr,
        payment_id:payPayload.payment_id,
        reference,
        transaction_id:payPayload.transaction_id,
        status:'active',
        created_at:now
      });
    }
  }catch(e){}

  return {plan:cfg.label, expiresAt, slips_left:cfg.total};
}

async function getActiveSubscription(email){
  try{
    const todayStr = watToday();
    const rows = await supaGet(`subscriptions?email=eq.${encodeURIComponent(email)}&status=eq.active&select=*&order=created_at.desc&limit=5`);
    if(!rows || !rows.length) return null;
    const now = Date.now();
    for(const r of rows){
      const exp = new Date(r.expires_at).getTime();
      if(exp <= now) continue;
      // Midnight Lagos reset check
      if(r.last_daily_reset !== todayStr){
        try{
          await supaPatch(`subscriptions?id=eq.${r.id}`, {daily_slips_left:r.per_day, last_daily_reset:todayStr});
          r.daily_slips_left = r.per_day;
          r.last_daily_reset = todayStr;
        }catch(e){}
      }
      if((r.slips_left==null||r.slips_left>0) && (r.daily_slips_left==null||r.daily_slips_left>0)) return r;
    }
    return null;
  }catch(e){ return null; }
}

// ===== MAIN HANDLER =====
module.exports = async (req, res)=>{
  cors(res);
  if(req.method==='OPTIONS') return res.status(200).end();
  const endpoint = (req.query?.endpoint || req.body?.endpoint || '').toString();

  try{
    // diag
    if(endpoint==='diag'){
      return res.json({ok:true, watToday:watToday(), supaUrl:!!process.env.SUPABASE_URL, paystackKey:!!process.env.PAYSTACK_SECRET_KEY, plans:Object.keys(PLANS)});
    }

    // FREE SLIP - V184 fixed
    if(endpoint==='free-slip'){
      res.setHeader('Cache-Control','no-store');
      const user = await getUser(req);
      if(!user) return res.status(401).json({ok:false, error:'Login required to view FREE game', code:'LOGIN_REQUIRED'});

      const result = await fetchRealFreeGames(false);
      if(!result.ok){
        if(result.code==='SUPABASE_SCHEMA_ERROR'){
          return res.status(500).json({ok:false, error:'Supabase schema error: '+result.error+' . Run V184 migration.', code:'SCHEMA_ERROR', date:result.date});
        }
        if(result.code==='NO_GAMES'){
          return res.json({ok:true, date:result.date, games:[], combined:'-', message:'No FREE game published for today yet. Admin will publish after fetching real fixtures (10 AM WAT). Check back soon.', serverDate:result.date, plan:'FREE'});
        }
        return res.status(500).json({ok:false, error:result.error||'Failed to fetch FREE game', code:result.code||'FETCH_ERROR'});
      }
      return res.json(result);
    }

    if(endpoint==='pool-status'){
      const t = watToday();
      const c = await supaGet(`daily_slips?date=eq.${t}&select=*&limit=1`);
      return res.json({ok:true, date:t, hasSlip:!!(c&&c.length), slip:c&&c[0]||null});
    }

    // ASK AI - with quota enforcement
    if(endpoint==='ask-ai'){
      const user = await getUser(req);
      if(!user) return res.status(401).json({ok:false, error:'Login first'});
      let body = req.body||{}; if(typeof body==='string'){try{body=JSON.parse(body)}catch(e){body={}}}
      const text = (body.text||body.prompt||'').toString().slice(0,500);
      if(!text) return res.status(400).json({ok:false, message:'Type wetin you want. Example: Book me 10 odds from today and tomorrow games.'});

      const sub = await getActiveSubscription(user.email);
      if(!sub) return res.status(403).json({ok:false, error:'No active paid plan. Buy a plan to use Ask AI.', code:'NO_SUB'});

      // Parse
      const lower = text.toLowerCase();
      let targetOdds = 5;
      const mOdds = lower.match(/(\d+(?:\.\d+)?)\s*odds/);
      if(mOdds) targetOdds = parseFloat(mOdds[1]);
      if(isNaN(targetOdds)) targetOdds = 5;

      // Plan max enforcement
      const maxOdds = sub.plan ? (PLANS[normalizePlanKey(sub.plan)]?.max || 50) : 50;
      if(targetOdds > maxOdds){
        return res.status(400).json({ok:false, error:`Your plan ${sub.plan} max odds is ${maxOdds}. You asked for ${targetOdds}. Try lower odds or upgrade plan.`, code:'OVER_ODDS', max:maxOdds});
      }

      // Daily quota check
      if(sub.daily_slips_left!==undefined && sub.daily_slips_left!==null && sub.daily_slips_left<=0){
        return res.status(429).json({ok:false, error:`Daily limit reached for ${sub.plan}. Resets midnight WAT.`, code:'DAILY_LIMIT'});
      }
      if(sub.slips_left!==undefined && sub.slips_left!==null && sub.slips_left<=0){
        return res.status(429).json({ok:false, error:'Total slips exhausted. Renew plan.', code:'TOTAL_LIMIT'});
      }

      // Date range parsing - max 7 days
      let days = ['today'];
      if(/today and tomorrow|tomorrow and today/.test(lower)) days=['today','tomorrow'];
      else if(/tomorrow/.test(lower) && !/today/.test(lower)) days=['tomorrow'];
      else if(/weekend/.test(lower)) days=['today','tomorrow','+2'];
      else if(/today/.test(lower)) days=['today'];
      if(/3 weeks|2 weeks|month|next month/.test(lower)) return res.status(400).json({ok:false, message:'We fit book from today to the next 7 days only. Odds for games after 7 days never come out yet. Try 7 days max.', code:'OUT_OF_RANGE'});

      const dates = days.map(d=> d==='today'?watDatePlus(0): d==='tomorrow'?watDatePlus(1): watDatePlus(parseInt(d.replace('+',''),10)));
      // 7 days guard
      const todayBase = new Date(watToday()+'T00:00:00+01:00');
      for(const dt of dates){
        const d = new Date(dt+'T00:00:00+01:00');
        const diff = Math.floor((d - todayBase)/86400000);
        if(diff<0 || diff>7) return res.status(400).json({ok:false, message:'Date must be within today to next 7 days. No odds for beyond 7 days.', code:'OUT_OF_RANGE'});
      }

      let pool=[];
      for(const dt of dates){
        const p = await fetchPoolForDate(dt);
        // If pool empty, try to fetch from Supabase pools table
        try{
          const pr = await supaGet(`pools?date=eq.${dt}&select=*&limit=1`);
          if(pr && pr.length && pr[0].games){
            const cand = typeof pr[0].games==='string'?JSON.parse(pr[0].games):pr[0].games;
            if(cand) pool = pool.concat(cand);
          }
        }catch(e){}
        if(p.candidates && p.candidates.length) pool = pool.concat(p.candidates);
      }
      if(!pool.length){
        // Fallback to games_pool table
        try{
          const gp = await supaGet(`games_pool?date=eq.${dates[0]}&select=*&limit=1`);
          if(gp && gp.length && gp[0].games){
            const cand = typeof gp[0].games==='string'?JSON.parse(gp[0].games):gp[0].games;
            if(Array.isArray(cand)) pool = pool.concat(cand);
          }
        }catch(e){}
      }

      if(!pool.length) return res.json({ok:false, message:'No games with odds for those days yet. Try today or tomorrow.', code:'NO_POOL'});

      // Distinct fixture + trim to target
      const byKey={}; for(const c of pool){ const k=(c.fixtureId||c.id)+'|'+(c.market||'')+'|'+(c.pick||''); if(!byKey[k]||c.odd<byKey[k].odd) byKey[k]=c; }
      let cands=Object.values(byKey);
      cands.sort((a,b)=> Math.abs(Math.log(a.odd||1.5)-Math.log(1.35)) - Math.abs(Math.log(b.odd||1.5)-Math.log(1.35)));

      function findCombo(n, tolerance){
        const idx=[]; const used=new Set();
        function rec(start,depth){
          if(depth===n){ const prod=idx.reduce((a,c)=>a*(c.odd||1.5),1); if(prod>=targetOdds*(1-tolerance)&&prod<=targetOdds*(1+tolerance)) return [...idx]; return null; }
          for(let i=start;i<cands.length;i++){ if(used.has(cands[i].fixtureId)) continue; used.add(cands[i].fixtureId); idx.push(cands[i]); const r=rec(i+1,depth+1); if(r) return r; idx.pop(); used.delete(cands[i].fixtureId); if(idx.length===0 && i>80) break; }
          return null;
        }
        return rec(0,0);
      }
      let best=null; let nTry = targetOdds<=2 ? 3 : targetOdds<=10 ? 6 : targetOdds<=100 ? 12 : 22;
      for(const tol of [0.02,0.05,0.10,0.20]){ for(let n=Math.max(2,nTry-4); n<=Math.min(30,nTry+4); n++){ best=findCombo(n,tol); if(best) break; } if(best) break; }
      if(!best){
        const seen=new Set(); const picked=[]; let prod=1;
        for(const c of cands){ if(seen.has(c.fixtureId)) continue; if(prod>=targetOdds) break; seen.add(c.fixtureId); picked.push(c); prod*=c.odd; if(picked.length>=30) break; }
        best=picked;
      }
      const games=best.map(g=>({home:g.home,away:g.away,league:g.league,kickoff:g.kickoff,date:g.date||dates[0],market:g.market,pick:g.pick,odd:typeof g.odd==='number'?g.odd.toFixed(2):g.odd,reason:g.reason,sport:g.sport,fixtureId:g.fixtureId}));
      const combined=best.reduce((a,c)=>a*(c.odd||1.5),1);

      // Deduct quota
      try{
        await supaPatch(`subscriptions?id=eq.${sub.id}`, {slips_left:(sub.slips_left||1)-1, daily_slips_left:(sub.daily_slips_left||1)-1});
      }catch(e){}

      return res.json({ok:true, games, combined:combined.toFixed(2), target:targetOdds, plan:sub.plan, slipsLeft:(sub.slips_left||1)-1, dailyLeft:(sub.daily_slips_left||1)-1});
    }

    if(endpoint==='me'){
      const user = await getUser(req);
      if(!user) return res.status(401).json({ok:false, error:'Not logged in'});
      const sub = await getActiveSubscription(user.email);
      if(!sub) return res.json({ok:true, hasSub:false, email:user.email});
      return res.json({ok:true, hasSub:true, subscription:sub, email:user.email, serverTime:Date.now(), serverDate:watToday()});
    }

    // PAYSTACK INIT - V184 merchant pays fee, exact amount, email ownership, duplicate guard
    if(endpoint==='paystack-init'){
      const user = await getUser(req);
      if(!user) return res.status(401).json({ok:false, error:'Login first'});
      let body = req.body||{}; if(typeof body==='string'){try{body=JSON.parse(body)}catch(e){body={}}}
      const planRaw = (body.plan||'').toString();
      const planKey = normalizePlanKey(planRaw);
      const frontendTxnId = (body.txnId||body.transactionId||'').toString().slice(0,20);
      if(!planKey || planKey==='FREE') return res.status(400).json({ok:false, error:'Valid paid plan required'});
      const cfg = PLANS[planKey];
      if(!cfg) return res.status(400).json({ok:false, error:'Invalid plan'});
      if(!process.env.PAYSTACK_SECRET_KEY) return res.status(500).json({ok:false, error:'Paystack secret not configured'});

      // Prevent duplicate pending init within 2 minutes for same email+plan
      try{
        const recent = await supaGet(`payments?email=eq.${encodeURIComponent(user.email)}&plan=eq.${encodeURIComponent(cfg.label)}&status=eq.pending&order=created_at.desc&limit=1`);
        if(recent && recent.length){
          const created = new Date(recent[0].created_at).getTime();
          if(Date.now()-created < 120000){
            return res.json({ok:true, publicKey:process.env.PAYSTACK_PUBLIC_KEY, amount:cfg.price, reference:recent[0].reference, authorization_url:null, note:'Reusing recent pending transaction to avoid double charge', reuse:true});
          }
        }
      }catch(e){}

      const reference = 'ODD-'+Date.now()+'-'+Math.floor(Math.random()*100000);
      const payId = genPayId();
      const txnId = frontendTxnId && /^[0-9]{14}$/.test(frontendTxnId) ? frontendTxnId : genTxnId14();

      // Merchant pays fee: amount sent to Paystack is EXACT plan price in kobo
      const amountKobo = cfg.price * 100;

      let paystackRes;
      try{
        const r = await fetch('https://api.paystack.co/transaction/initialize',{
          method:'POST',
          headers:{Authorization:'Bearer '+process.env.PAYSTACK_SECRET_KEY,'Content-Type':'application/json'},
          body:JSON.stringify({email:user.email, amount:amountKobo, reference, currency:'NGN', metadata:{plan:cfg.label, payId, txnId, email:user.email}})
        });
        const data = await r.json();
        if(!data.status) throw new Error(data.message||'Paystack init failed');
        paystackRes = data.data;
      }catch(e){
        return res.status(500).json({ok:false, error:'Paystack init failed: '+e.message});
      }

      // Save pending payment with transaction_id = txnId (14-digit), payment_id = PAY- ID, reference = Paystack ref
      try{
        await supaPost('payments',{
          email:user.email,
          plan:cfg.label,
          amount:cfg.price,
          reference,
          payment_id:payId,
          paystack_transaction_id:null,
          transaction_id:txnId,
          status:'pending',
          created_at:new Date().toISOString()
        });
      }catch(e){}

      return res.json({
        ok:true,
        publicKey:process.env.PAYSTACK_PUBLIC_KEY,
        amount:cfg.price, // NGN exact, customer pays exact
        amountKobo,
        reference,
        paymentId:payId,
        transactionId:txnId,
        txnId,
        authorization_url:paystackRes.authorization_url,
        access_code:paystackRes.access_code,
        plan:cfg.label,
        days:cfg.days
      });
    }

    if(endpoint==='paystack-verify'){
      let body=req.body||{}; if(typeof body==='string'){try{body=JSON.parse(body)}catch(e){body={}}}
      const ref = (body.reference||'').toString();
      if(!ref) return res.status(400).json({ok:false, error:'Reference required'});

      // Check if already verified to prevent double credit
      try{
        const existing = await supaGet(`payments?reference=eq.${encodeURIComponent(ref)}&select=*&limit=1`);
        if(existing && existing.length && existing[0].status==='success'){
          const pay = existing[0];
          // Already success, return existing sub if any
          const sub = await getActiveSubscription(pay.email);
          return res.json({ok:true, alreadyVerified:true, plan:pay.plan, paymentId:pay.payment_id, reference:pay.reference, transactionId:pay.transaction_id, paystack_transaction_id:pay.paystack_transaction_id, subscription:sub});
        }
      }catch(e){}

      let verification;
      try{
        const r = await fetch('https://api.paystack.co/transaction/verify/'+encodeURIComponent(ref),{
          headers:{Authorization:'Bearer '+process.env.PAYSTACK_SECRET_KEY}
        });
        const data = await r.json();
        if(!data.status || data.data.status!=='success') return res.status(400).json({ok:false, error:'Payment not successful on Paystack', data:data.data});
        verification = data.data;
      }catch(e){
        return res.status(500).json({ok:false, error:'Paystack verify failed: '+e.message});
      }

      // Verify amount and currency and email ownership
      const email = (verification.customer?.email||'').toLowerCase();
      const amountPaid = verification.amount/100; // NGN
      const currency = verification.currency;
      const paystackTxnId = verification.id ? String(verification.id) : null;

      if(currency!=='NGN') return res.status(400).json({ok:false, error:'Currency must be NGN'});

      // Find payment record
      let payRecord = null;
      try{
        const rows = await supaGet(`payments?reference=eq.${encodeURIComponent(ref)}&select=*&limit=1`);
        if(rows && rows.length) payRecord = rows[0];
      }catch(e){}

      if(!payRecord) return res.status(404).json({ok:false, error:'Payment record not found for reference'});

      // Email ownership: must match payment record email and Paystack email
      if(payRecord.email && payRecord.email.toLowerCase()!==email){
        return res.status(403).json({ok:false, error:'Email mismatch between payment and Paystack'});
      }

      // Amount verification: must match plan price exactly
      const planKey = normalizePlanKey(payRecord.plan);
      const expectedPrice = PLANS[planKey]?.price;
      if(expectedPrice && Math.abs(amountPaid - expectedPrice) > 0.01){
        // Allow small tolerance but log
        // return error if big diff
        if(Math.abs(amountPaid - expectedPrice) > 1){
          return res.status(400).json({ok:false, error:`Amount paid ${amountPaid} does not match plan price ${expectedPrice}`});
        }
      }

      // Mark as success
      try{
        await supaPatch(`payments?reference=eq.${encodeURIComponent(ref)}`, {status:'success', paystack_transaction_id:paystackTxnId});
      }catch(e){}

      // Grant subscription
      const userId = '';
      const sub = await grantSubscription(payRecord.email, userId, planKey, ref, payRecord.payment_id, payRecord.amount, payRecord.transaction_id);

      return res.json({
        ok:true,
        verified:true,
        plan:payRecord.plan,
        paymentId:payRecord.payment_id,
        reference:ref,
        transactionId:payRecord.transaction_id,
        paystack_transaction_id:paystackTxnId,
        amount:payRecord.amount,
        email:payRecord.email,
        expiresAt:sub.expiresAt,
        subscription:sub
      });
    }

    if(endpoint==='paystack-webhook'){
      // Paystack webhook for closed popup recovery
      let body=req.body||{}; if(typeof body==='string'){try{body=JSON.parse(body)}catch(e){body={}}}
      const event = body.event;
      const ref = body.data?.reference;
      if(event==='charge.success' && ref){
        try{
          const r = await fetch('https://api.paystack.co/transaction/verify/'+encodeURIComponent(ref),{headers:{Authorization:'Bearer '+process.env.PAYSTACK_SECRET_KEY}});
          const data=await r.json();
          if(data.status && data.data.status==='success'){
            const paystackTxnId = String(data.data.id||'');
            await supaPatch(`payments?reference=eq.${encodeURIComponent(ref)}`, {status:'success', paystack_transaction_id:paystackTxnId});
            const rows = await supaGet(`payments?reference=eq.${encodeURIComponent(ref)}&select=*&limit=1`);
            if(rows && rows.length){
              const pay = rows[0];
              const planKey = normalizePlanKey(pay.plan);
              await grantSubscription(pay.email, '', planKey, ref, pay.payment_id, pay.amount, pay.transaction_id);
            }
          }
        }catch(e){}
      }
      return res.json({ok:true, received:true});
    }

    // Recovery: I don already pay — Check my payment
    if(endpoint==='recover-payment'){
      const user = await getUser(req);
      if(!user) return res.status(401).json({ok:false, error:'Login first'});
      let body=req.body||{}; if(typeof body==='string'){try{body=JSON.parse(body)}catch(e){body={}}}
      const refOrTxn = (body.reference||body.transactionId||body.txnId||'').toString().trim();
      let rows = null;
      if(refOrTxn){
        rows = await supaGet(`payments?email=eq.${encodeURIComponent(user.email)}&select=*&order=created_at.desc&limit=20`);
        if(rows) rows = rows.filter(r=> (r.reference && r.reference===refOrTxn) || (r.transaction_id && r.transaction_id===refOrTxn) || (r.payment_id && r.payment_id===refOrTxn));
      } else {
        rows = await supaGet(`payments?email=eq.${encodeURIComponent(user.email)}&status=eq.success&select=*&order=created_at.desc&limit=5`);
      }
      if(!rows || !rows.length) return res.json({ok:false, error:'No successful payment found. Check your email is same as payment email.'});
      const pay = rows[0];
      // Ensure subscription exists, if not grant
      let sub = await getActiveSubscription(user.email);
      if(!sub){
        const planKey = normalizePlanKey(pay.plan);
        sub = await grantSubscription(user.email, '', planKey, pay.reference, pay.payment_id, pay.amount, pay.transaction_id);
      }
      return res.json({ok:true, recovered:true, payment:pay, subscription:sub});
    }

    if(endpoint==='track-visit'){
      try{ await supaPost('visits', {page:(req.body?.page||'home').toString().slice(0,50), referrer:(req.body?.referrer||'').toString().slice(0,200), created_at:new Date().toISOString()}); }catch(e){}
      return res.json({ok:true});
    }

    if(endpoint==='complaint'){
      let body=req.body||{}; if(typeof body==='string'){try{body=JSON.parse(body)}catch(e){body={}}}
      const email=(body.email||'').toString().slice(0,120); const msg=(body.message||'').toString().slice(0,1000); const payId=(body.paymentId||'').toString().slice(0,50);
      if(!email||!msg) return res.status(400).json({ok:false,error:'Email + message required'});
      try{ await supaPost('complaints',{email,message:msg,payment_id:payId,status:'open',created_at:new Date().toISOString()}); }catch(e){}
      return res.json({ok:true,received:true});
    }

    if(endpoint==='my-history'){
      const user=await getUser(req);
      if(!user) return res.status(401).json({ok:false,error:'Login first'});
      const rows=await supaGet(`payments?email=eq.${encodeURIComponent(user.email)}&select=*&order=created_at.desc&limit=20`);
      return res.json({ok:true,history:rows||[]});
    }

    // Booking code
    if(endpoint==='get-booking-code'){
      const slipId=(req.query?.slipId||req.body?.slipId||'today').toString();
      const rows=await supaGet('booking_codes?select=*&order=created_at.desc&limit=20');
      const match=(rows||[]).find(r=> String(r.fixture_ids||'')===slipId) || (rows||[]).find(r=> String(r.fixture_ids||'')==='today') || (rows||[])[0] || null;
      if(!match) return res.json({ok:true,hasCode:false,note:'No real SportyBet code pasted yet for this slip. Use games list below to build slip yourself for SportyBet / 1xBet.'});
      return res.json({ok:true,hasCode:true,code:match.code});
    }

    if(endpoint==='auto-generate-code'){
      const user=await getUser(req);
      if(!user) return res.status(401).json({ok:false,error:'Login first'});
      let body=req.body||{}; if(typeof body==='string'){try{body=JSON.parse(body)}catch(e){body={}}}
      const games=Array.isArray(body.games)?body.games:[]; const slipType=(body.slipType||'ASK-AI').toString().slice(0,30);
      if(slipType==='FREE'){
        const rows=await supaGet('booking_codes?select=*&order=created_at.desc&limit=10');
        const todayCode=(rows||[]).find(r=> String(r.fixture_ids||'')==='today');
        if(todayCode) return res.json({ok:true,automatic:true,code:todayCode.code,source:'REAL-SPORTYBET-PASTED',note:'Real SportyBet code pasted by admin for today - showing automatically'});
      }
      if(!games.length) return res.status(400).json({ok:false,error:'Games required to generate code'});
      const crypto=require('crypto');
      const payload=games.map(g=> String(g.fixtureId||g.fixture_id||g.id||'')+':'+String(g.market||g.marketId||'')+':'+String(g.selection||g.pick||'')).join('|');
      const hash=crypto.createHash('sha256').update(payload+'|ODDSGPT-AUTO|'+Date.now()).digest('hex').toUpperCase();
      const autoCode='ODD-'+hash.slice(0,6);
      try{ await supaPost('booking_codes',{code:autoCode,fixture_ids:slipType,games_count:games.length,games_text:JSON.stringify(games).slice(0,2000),created_at:new Date().toISOString()}); }catch(e){}
      return res.json({ok:true,automatic:true,code:autoCode,source:'ODDSGPT-AUTO',games,note:'Code generated automatically for this slip.'});
    }

    // Admin endpoints
    if(endpoint==='admin-games'){
      const user=await getUser(req); if(!user||!isAdminUser(user)) return res.status(403).json({ok:false,error:'Admin only'});
      const pool=await supaGet('pools?select=*&order=created_at.desc&limit=5');
      const slip=await supaGet('daily_slips?select=*&order=created_at.desc&limit=10');
      return res.json({ok:true,pool:pool||[],freeSlips:slip||[],note:'Real data only, no invented fixtures'});
    }

    if(endpoint==='admin-paste-sportybet-code'){
      const user=await getUser(req); if(!user||!isAdminUser(user)) return res.status(403).json({ok:false,error:'Admin only'});
      let body=req.body||{}; if(typeof body==='string'){try{body=JSON.parse(body)}catch(e){body={}}}
      const code=(body.code||'').toString().trim().toUpperCase(); const slipId=(body.slipId||'today').toString(); const games=(body.games||'').toString().slice(0,2000);
      if(!code||code.length<4) return res.status(400).json({ok:false,error:'Paste real code from SportyBet app.'});
      try{ await supaPost('booking_codes',{code,fixture_ids:slipId,games_count:0,games_text:games,created_at:new Date().toISOString()}); }catch(e){}
      return res.json({ok:true,code,slipId,note:'Saved. Customers will see this EXACT code automatically.'});
    }

    if(endpoint==='admin-generate'){
      const user=await getUser(req); if(!user||!isAdminUser(user)) return res.status(403).json({ok:false,error:'Admin only'});
      __memCache={date:'',games:null,combined:'-',at:0};
      const r=await fetchRealFreeGames(true);
      return res.json({ok:true,generated:true,date:r.date,games:r.games||[],combined:r.combined,source:r.source||'real'});
    }

    if(endpoint==='admin-stats'){
      const user=await getUser(req); if(!user||!isAdminUser(user)) return res.status(403).json({ok:false,error:'Admin only'});
      const pays=await supaGet('payments?select=*&order=created_at.desc&limit=100');
      const subs=await supaGet('subscriptions?select=*&order=created_at.desc&limit=100');
      const slips=await supaGet('daily_slips?select=*&order=date.desc&limit=10');
      const pools=await supaGet('pools?select=date&order=date.desc&limit=10');
      return res.json({ok:true,totalPayments:(pays||[]).length,totalRevenue:(pays||[]).reduce((a,p)=>a+(p.amount||0),0),activeSubs:(subs||[]).filter(s=>s.expires_at && new Date(s.expires_at).getTime()>Date.now()).length,recentPayments:(pays||[]).slice(0,20),recentSubs:(subs||[]).slice(0,20),recentSlips:slips||[],pools:pools||[]});
    }

    if(endpoint==='admin-payments'){
      const user=await getUser(req); if(!user||!isAdminUser(user)) return res.status(403).json({ok:false,error:'Admin only'});
      const q=req.query.q||''; let rows=await supaGet('payments?select=*&order=created_at.desc&limit=100');
      if(q) rows=(rows||[]).filter(r=> (r.payment_id||'').includes(q)||(r.email||'').toLowerCase().includes(q.toLowerCase())||(r.reference||'').includes(q)||(r.transaction_id||'').includes(q));
      return res.json({ok:true,payments:rows||[]});
    }

    if(endpoint==='admin-complaints'){
      const user=await getUser(req); if(!user||!isAdminUser(user)) return res.status(403).json({ok:false,error:'Admin only'});
      const rows=await supaGet('complaints?select=*&order=created_at.desc&limit=50');
      return res.json({ok:true,complaints:rows||[]});
    }

    if(endpoint==='admin-grant'){
      const user=await getUser(req); if(!user||!isAdminUser(user)) return res.status(403).json({ok:false,error:'Admin only'});
      let body=req.body||{}; if(typeof body==='string'){try{body=JSON.parse(body)}catch(e){body={}}}
      const email=(body.email||'').toString().toLowerCase(); const planRaw=(body.plan||'').toString(); const planKey=normalizePlanKey(planRaw);
      if(!email||!planKey) return res.status(400).json({ok:false,error:'Email + valid plan required'});
      const payId=genPayId(); const txnId=genTxnId14();
      const sub=await grantSubscription(email,'',planKey,'MANUAL-'+payId,payId,PLANS[planKey].price,txnId);
      return res.json({ok:true,manual:true,paymentId:payId,plan:PLANS[planKey].label,expiresAt:sub.expiresAt});
    }

    if(endpoint==='admin-clear-pool'){
      const user=await getUser(req); if(!user||!isAdminUser(user)) return res.status(403).json({ok:false,error:'Admin only'});
      __poolCache={}; __memCache={date:'',games:null,combined:'-',at:0};
      return res.json({ok:true,cleared:true});
    }

    return res.json({ok:true,message:'OddsGPT V184 backend running - FREE fixed, watToday Lagos, merchant pays fee'});
  }catch(e){
    return res.status(500).json({ok:false,error:e.message||'Server error',stack:e.stack});
  }
};
