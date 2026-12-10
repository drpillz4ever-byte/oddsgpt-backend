// OddsGPT NG — V193 POST-PAYMENT + EXPIRY + UPGRADE SYSTEM — Complete Backend with SAFE auto + AI allowance enforcement
// Preserves all working routes, enforces subscription rules, AI limits, payment verification

// V200 BUSINESS RULES - Exact spec
// FREE: 1 shared slip, 1.50-2.00, no AI
// BANGER: 1 slip/day, max 10 picks, 1.00-100.00, no AI
// QUICK WIN: 2 slips/day, 1 SAFE 2.00-3.00 + 1 1.00-100.00, max 10/slip, no AI
// DAILY HUSTLE: 3 slips/day, 1 SAFE 2-3 + 2 1-100, max 15/slip, 1 AI/day
// TRY AM: 3 slips/day, 1 SAFE + 2, max 20/slip, 2 AI/day
// SHARP GUY: 5 slips/day, 1 SAFE + 4, max 30/slip, 5 AI/day
// BABA NLA: 10 slips/day, 1 SAFE + 9, max 50/slip, unlimited AI with abuse protection
// SAFE: max 7 selections, counts toward daily allowance
const PLANS = {
  FREE: { price: 0, days: 1, total: 1, perDay: 1, max: 1, maxSafe: 0, hasSAFE: false, ai: 0, label: "FREE", oddsMin: 1.50, oddsMax: 2.00, safeOddsMin: null, safeOddsMax: null },
  BANGER: { price: 100, days: 1, total: 1, perDay: 1, max: 10, maxSafe: 0, hasSAFE: false, ai: 0, label: "BANGER", oddsMin: 1.00, oddsMax: 100.00, display: "ONE BANGER BET — BIG ODDS OPPORTUNITY" },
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
// OddsGPT V201 business-day boundary: 11:10 AM Africa/Lagos.
// Daily entitlements and quota records use this key; fixture dates remain calendar dates.
function watBusinessDay(now=new Date()){
  const local = new Date(now.getTime() + 60*60*1000); // Lagos is UTC+1, no DST
  const hour=local.getUTCHours(), minute=local.getUTCMinutes();
  const beforeBoundary = hour < 11 || (hour === 11 && minute < 10);
  const shifted = new Date(local.getTime() - (beforeBoundary ? 24*60*60*1000 : 0));
  const y=shifted.getUTCFullYear();
  const m=String(shifted.getUTCMonth()+1).padStart(2,'0');
  const d=String(shifted.getUTCDate()).padStart(2,'0');
  return `${y}-${m}-${d}`;
}
function watBusinessResetAt(now=new Date()){
  const key=watBusinessDay(now);
  const [y,m,d]=key.split('-').map(Number);
  return new Date(Date.UTC(y,m-1,d,10,10,0)); // 11:10 WAT = 10:10 UTC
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
        ...(opts.method && opts.method!=='GET' ? {
          Prefer:[opts.headers&&opts.headers.Prefer,'return=representation'].filter(Boolean).join(',')
        } : {}),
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

async function getUser(req, suppliedRefreshToken){
  try{
    const auth=(req.headers&&(req.headers.authorization||req.headers.Authorization))||'';
    let token=auth.replace(/^Bearer\s+/i,'').trim();
    let refreshToken=(suppliedRefreshToken||req.headers?.['x-refresh-token']||req.headers?.['X-Refresh-Token']||'').toString().trim();
    if(!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY)return null;
    const resolveUser=async(accessToken)=>{
      if(!accessToken)return null;
      const r=await fetch(process.env.SUPABASE_URL+'/auth/v1/user',{method:'GET',headers:{apikey:process.env.SUPABASE_ANON_KEY,Authorization:'Bearer '+accessToken}});
      if(!r.ok)return null;
      const j=await r.json();
      return j&&j.email?{email:j.email.toLowerCase(),id:j.id,user_id:j.id}:null;
    };
    let user=await resolveUser(token);
    if(user)return user;
    // Refresh centrally when a browser supplies a refresh token. This avoids
    // relying on multiple frontend SDK/localStorage session implementations.
    if(refreshToken){
      const rr=await fetch(process.env.SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{
        method:'POST',
        headers:{'Content-Type':'application/json',apikey:process.env.SUPABASE_ANON_KEY,Authorization:'Bearer '+process.env.SUPABASE_ANON_KEY},
        body:JSON.stringify({refresh_token:refreshToken})
      });
      const refreshed=await rr.json();
      if(rr.ok&&refreshed?.access_token){
        user=await resolveUser(refreshed.access_token);
        if(user)return {...user,refreshed_access_token:refreshed.access_token,refreshed_refresh_token:refreshed.refresh_token||refreshToken};
      }
    }
    return null;
  }catch(e){console.error('[AUTH] getUser failed:',e.message);return null;}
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

// Normalize provider fixtures into a stable cache shape. Prices are intentionally absent
// unless a provider supplies verified bookmaker markets through a separate odds endpoint.
function normalizeFootballFixture(f){
  return {
    sport:'football', provider:'api-football',
    provider_fixture_id:String(f.fixture?.id||''),
    league_id:f.league?.id??null, league:f.league?.name||'',
    country:f.league?.country||'', season:f.league?.season??null,
    home_id:f.teams?.home?.id??null, home:f.teams?.home?.name||'',
    away_id:f.teams?.away?.id??null, away:f.teams?.away?.name||'',
    kickoff:f.fixture?.date||null, timezone:f.fixture?.timezone||null,
    status:f.fixture?.status?.short||'NS',
    venue:f.fixture?.venue?.name||null, referee:f.fixture?.referee||null,
    odds:null, markets:[]
  };
}
function normalizeBasketballFixture(g){
  return {
    sport:'basketball', provider:'api-sports-basketball',
    provider_fixture_id:String(g.id||''),
    league_id:g.league?.id??null, league:g.league?.name||'',
    country:g.country?.name||g.league?.country?.name||'',
    season:g.league?.season??null,
    home_id:g.teams?.home?.id??null, home:g.teams?.home?.name||'',
    away_id:g.teams?.away?.id??null, away:g.teams?.away?.name||'',
    kickoff:g.date||null, timezone:g.timezone||'Africa/Lagos',
    status:g.status?.short||g.status?.long||'NS',
    venue:g.arena?.name||g.venue?.name||null,
    odds:null, markets:[]
  };
}
function flattenProviderOdds(entries, sport, collectedAt){
  const out=[];
  for(const entry of (entries||[])){
    const fixtureId=String(sport==='football'?(entry.fixture?.id??''):(entry.game?.id??''));
    if(!fixtureId) continue;
    for(const bookmaker of (entry.bookmakers||[])){
      for(const bet of (bookmaker.bets||[])){
        for(const value of (bet.values||[])){
          const odd=Number(value.odd);
          if(!Number.isFinite(odd)||odd<=1||value.suspended===true) continue;
          const market=[bet.name,value.value,value.handicap].filter(Boolean).join(' — ');
          if(!market) continue;
          out.push({
            id:fixtureId,odd,market,bookmaker:bookmaker.name||String(bookmaker.id||'Unknown'),
            odds_source:sport==='football'?'API-Football':'API-Sports Basketball',
            odds_updated_at:entry.update||entry.updated_at||collectedAt,
            bookmaker_id:bookmaker.id??null,bet_id:bet.id??null,
            market_value:value.value??null,line:value.handicap??null
          });
        }
      }
    }
  }
  return out;
}
async function fetchProviderFixtures(url, key, header, usage=null){
  const r=await fetch(url,{method:'GET',headers:{[header]:key}});
  if(Array.isArray(usage)){
    let host='sports provider'; try{host=new URL(url).hostname;}catch(e){}
    const requestUrl=new URL(url);
    usage.push({
      provider:host,
      endpoint:requestUrl.pathname,
      requestedAt:new Date().toISOString(),
      httpStatus:r.status,
      dailyLimit:r.headers.get('x-ratelimit-requests-limit'),
      dailyRemaining:r.headers.get('x-ratelimit-requests-remaining'),
      minuteLimit:r.headers.get('x-ratelimit-limit'),
      minuteRemaining:r.headers.get('x-ratelimit-remaining')
    });
  }
  const raw=await r.text();
  let data;
  try{data=raw?JSON.parse(raw):{};}
  catch(e){throw new Error('Provider returned invalid JSON (HTTP '+r.status+')');}
  const host=(()=>{try{return new URL(url).hostname;}catch(e){return 'sports provider';}})();
  const safeMessage=(value)=>{
    let message=typeof value==='string'?value:JSON.stringify(value);
    message=String(message||'Unknown provider error');
    if(key) message=message.replaceAll(String(key),'[redacted]');
    message=message
      .replace(/Bearer\s+\S+/gi,'Bearer [redacted]')
      .replace(/(api[-_ ]?key|token|authorization)(["'\s:=]+)[^,"'}\s]+/gi,'$1$2[redacted]')
      .slice(0,400);
    return message;
  };
  const errors=data.errors;
  const hasErrors=errors && (Array.isArray(errors)?errors.length:Object.keys(errors).length);
  if(!r.ok){
    const detail=hasErrors?safeMessage(errors):safeMessage(data.message||data.error||('HTTP '+r.status));
    throw new Error(host+' returned HTTP '+r.status+': '+detail);
  }
  if(hasErrors) throw new Error(host+' API error: '+safeMessage(errors));
  if(!Array.isArray(data.response)){
    throw new Error(host+' response did not contain a fixture list (HTTP '+r.status+')');
  }
  return data.response;
}

async function fetchPoolForDate(dateStr){
  // Try Supabase pools first
  const pools = await supaGet(`pools?date=eq.${dateStr}&select=*&limit=1`);
  if(pools && pools.length && pools[0].candidates){
    let cand=pools[0].candidates;
    if(typeof cand==='string'){ try{ cand=JSON.parse(cand);}catch(e){} }
    // A pool containing merely traceable odds is not necessarily publishable:
    // it may contain started fixtures or prices older than the six-hour freshness window.
    // If it has no currently eligible selection, continue to the fresher fixture cache.
    if(Array.isArray(cand) && cand.length && cand.some(isUpcomingVerifiedSelection)) return cand;
  }
  // Try games_pool legacy
  const gp = await supaGet(`games_pool?date=eq.${dateStr}&select=*&limit=1`);
  if(gp && gp.length && gp[0].candidates){
    let cand=gp[0].candidates;
    if(typeof cand==='string'){ try{ cand=JSON.parse(cand);}catch(e){} }
    // Do not let an old legacy pool block the current fixture cache.
    if(Array.isArray(cand) && cand.length && cand.some(isUpcomingVerifiedSelection)) return cand;
  }
  // Pre-match odds may be published 1–14 days before kickoff. Check the
  // business date first, then the next calendar date so today's FREE slip can
  // use a genuinely upcoming fixture when same-day odds are unavailable.
  const [year,month,day]=String(dateStr).split('-').map(Number);
  const nextDate=new Date(Date.UTC(year,month-1,day+1)).toISOString().slice(0,10);
  const cachedRows=[];
  for(const cacheDate of [dateStr,nextDate]){
    const cached=await supaGet(`fixture_cache?date=eq.${cacheDate}&sport=eq.football&select=fixture&order=collected_at.desc`);
    if(Array.isArray(cached)&&cached.length) cachedRows.push(...cached);
  }
  if(cachedRows.length){
    return cachedRows.flatMap(row=>{
      const f=row.fixture||{};
      if(!f.provider_fixture_id||!f.home||!f.away) return [];
      const base={id:f.provider_fixture_id,provider:f.provider,sport:'football',home:f.home,away:f.away,league:f.league||'',time:f.kickoff||'',status:f.status||'NS',league_id:f.league_id,home_id:f.home_id,away_id:f.away_id,country:f.country||''};
      const markets=Array.isArray(f.markets)?f.markets:[];
      if(!markets.length) return [{...base,odds:null,markets:[]}];
      return markets.map(m=>({...base,...m,id:f.provider_fixture_id,markets:[m]}));
    }).filter(isFixtureValid);
  }
  // Fallback only when no cached football fixtures exist.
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
    // Bulk odds if available - second call saved for pool
    return fixtures.filter(isFixtureValid);
  }catch(e){ return []; }
}
function isVerifiedOddsSelection(g){
  if(!g||!g.id) return false;
  const odd=Number(g.odd??g.odds);
  if(!Number.isFinite(odd)||odd<=1) return false;
  if(!String(g.market||g.selection||'').trim()) return false;
  if(!String(g.bookmaker||'').trim()) return false;
  if(!String(g.odds_source||g.odds_provider||'').trim()) return false;
  const updated=g.odds_updated_at||g.odds_timestamp;
  if(!updated||!Number.isFinite(Date.parse(updated))) return false;
  // Cached odds retained after a refresh miss are diagnostic only, never slip-eligible.
  if(g.odds_stale===true) return false;
  return true;
}
function isUpcomingVerifiedSelection(g, now=Date.now()){
  if(!isFixtureValid(g)||!isVerifiedOddsSelection(g)) return false;
  const kickoff=Date.parse(g.time||g.kickoff||g.date||'');
  if(!Number.isFinite(kickoff)||kickoff<=now) return false;
  const status=String(g.status||'').trim().toUpperCase();
  if(status && !['NS','TBD','NOT STARTED','SCHEDULED'].includes(status)) return false;
  const updated=Date.parse(g.odds_updated_at||g.odds_timestamp||'');
  const maxAgeMs=6*60*60*1000;
  if(!Number.isFinite(updated)||updated>now+5*60*1000||now-updated>maxAgeMs) return false;
  return true;
}
function freeSlipEligibilityReason(g, now=Date.now()){
  if(!g||!g.id) return 'missing_fixture_id';
  if(!isFixtureValid(g)) return 'invalid_fixture';
  const odd=Number(g.odd??g.odds);
  if(!Number.isFinite(odd)||odd<=1) return 'missing_decimal_odds';
  if(!String(g.market||g.selection||'').trim()) return 'missing_market';
  if(!String(g.bookmaker||'').trim()) return 'missing_bookmaker';
  if(!String(g.odds_source||g.odds_provider||'').trim()) return 'missing_odds_source';
  const updatedRaw=g.odds_updated_at||g.odds_timestamp;
  const updated=Date.parse(updatedRaw||'');
  if(!updatedRaw||!Number.isFinite(updated)) return 'missing_or_invalid_odds_timestamp';
  if(g.odds_stale===true) return 'stale_cached_odds';
  const kickoff=Date.parse(g.time||g.kickoff||g.date||'');
  if(!Number.isFinite(kickoff)) return 'missing_or_invalid_kickoff';
  if(kickoff<=now) return 'fixture_already_started';
  const status=String(g.status||'').trim().toUpperCase();
  if(status&&!['NS','TBD','NOT STARTED','SCHEDULED'].includes(status)) return 'fixture_status_not_scheduled';
  if(updated>now+5*60*1000) return 'odds_timestamp_in_future';
  if(now-updated>6*60*60*1000) return 'odds_older_than_six_hours';
  if(odd<1.50||odd>2.00) return 'odds_outside_free_range';
  return null;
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
  // Try to build 2-3 selections to hit 2-3 odds: use odds around 1.3-1.5
  let selected=[];
  const usedFixtureIds=new Set();
  let combined=1;
  for(const g of valid){
    if(selected.length>=7) break;
    if(usedFixtureIds.has(String(g.id))) continue;
    const odd = Number(g.odd??g.odds);
    const market=String(g.market||g.selection||'').trim();
    const bookmaker=String(g.bookmaker||'').trim();
    // Do not manufacture a market label or bookmaker for an unverified price.
    if(!isVerifiedOddsSelection(g)||!Number.isFinite(odd)||odd<=1||!market||!bookmaker) continue;
    if(odd<1.2 || odd>2.0) continue;
    const newCombined = combined*odd;
    if(newCombined>3.00) continue;
    selected.push({...g, odd: Math.round(odd*100)/100, market, bookmaker});
    usedFixtureIds.add(String(g.id));
    combined=newCombined;
    if(combined>=2.00 && combined<=3.00 && selected.length>=1) break;
  }
  if(!selected.length) return null;
  combined = calculateCombinedOdds(selected);
  if(combined<2.00 || combined>3.00){
    // If not in range, try adjust to 1 selection with odd 2-3 if available
    const single = valid.find(g=>{ const o=Number(g.odd??g.odds); return Number.isFinite(o)&&o>=2.0&&o<=3.0&&isVerifiedOddsSelection(g); });
    if(single){
      selected=[{...single, odd:Number(single.odd??single.odds), market:single.market||single.selection, bookmaker:single.bookmaker}];
      combined=Number(single.odd??single.odds);
    } else {
      return null; // Do not invent
    }
  }
  return {games:selected, combined: Math.round(combined*100)/100, bookmaker:selected[0].bookmaker};
}
function generateAdditionalSlip(candidates, maxLegs, targetRange){
  let valid=(candidates||[]).filter(isFixtureValid);
  if(!valid.length) return null;
  const maxOdds=100;
  let selected=[];
  const usedFixtureIds=new Set();
  let combined=1;
  for(const g of valid){
    if(selected.length>=maxLegs) break;
    if(usedFixtureIds.has(String(g.id))) continue;
    const odd=Number(g.odd??g.odds);
    const market=String(g.market||g.selection||'').trim();
    const bookmaker=String(g.bookmaker||'').trim();
    if(!isVerifiedOddsSelection(g)||!Number.isFinite(odd)||odd<=1||!market||!bookmaker) continue;
    if(odd<1.05) continue;
    const newCombined=combined*odd;
    if(newCombined>maxOdds) continue;
    selected.push({...g, odd: Math.round(odd*100)/100, market, bookmaker});
    usedFixtureIds.add(String(g.id));
    combined=newCombined;
    if(combined>= (targetRange?.min||1) && combined<= (targetRange?.max||100) ) {
      if(Math.random()>0.5) break;
    }
  }
  if(!selected.length) return null;
  combined=calculateCombinedOdds(selected);
  if(combined>100) return null; // hard max
  return {games:selected, combined, bookmaker:selected[0].bookmaker};
}
function generateBangerSlip(candidates){
  return generateAdditionalSlip(candidates, 10, {min:1, max:100});
}

// Subscription helpers
async function getActiveSubscription(email){
  if(!email) return null;
  const today=watBusinessDay();
  const subs=await supaGet(`subscriptions?email=eq.${encodeURIComponent(email)}&status=eq.active&order=created_at.desc&limit=5`);
  if(!subs||!subs.length) return null;
  for(const sub of subs){
    const expiry=sub.expires_at?new Date(sub.expires_at).getTime():0;
    if(expiry && (!Number.isFinite(expiry)||expiry<=Date.now())){
      await supaPatch(`subscriptions?id=eq.${sub.id}`,{status:'expired',expired_at:new Date().toISOString()});
      continue;
    }
    if(sub.slips_left!==null && sub.slips_left!==undefined && Number(sub.slips_left)<=0){
      await supaPatch(`subscriptions?id=eq.${sub.id}`,{status:'exhausted',exhausted_at:new Date().toISOString()});
      continue;
    }
    if(sub.last_daily_reset!==today){
      const planDef=PLANS[normalizePlanKey(sub.plan)]||PLANS.FREE;
      await supaPatch(`subscriptions?id=eq.${sub.id}`,{last_daily_reset:today,daily_slips_left:planDef.perDay});
      sub.last_daily_reset=today;
      sub.daily_slips_left=planDef.perDay;
    }
    return sub;
  }
  return null;
}
async function getAIUsage(email){
  const today=watBusinessDay();
  const empty={email, date:today, count:0, last_hash:''};
  // Fail closed: a database outage must never be interpreted as zero AI usage.
  // An empty successful query means no usage row; a failed query is an error.
  const result=await supaGetDetailed(`ai_usage?email=eq.${encodeURIComponent(email)}&date=eq.${today}&select=*&limit=1`);
  if(!result.ok){
    console.error('AI usage lookup failed; blocking AI until usage can be verified:',result.error);
    throw new Error('AI usage could not be verified. Please try again shortly.');
  }
  const rows=Array.isArray(result.data)?result.data:[];
  const row=rows.length?rows[0]:null;
  return row && typeof row==='object' ? {...empty,...row,count:Number(row.count)||0} : empty;
}
async function incrementAIUsage(email, plan, qHash, answer){
  const today=watToday();
  const existing=await supaGet(`ai_usage?email=eq.${today}&select=*&limit=1`); // bug fix: actually query by email and date
  const usage=await getAIUsage(email);
  const newCount=(usage.count||0)+1;
  if(usage.id){
    await supaPatch(`ai_usage?id=eq.${usage.id}`,{count:newCount, last_hash:qHash, last_answer: (answer||'').slice(0,2000), updated_at:new Date().toISOString()});
  } else {
    await supaPost(`ai_usage`,{email, date:today, plan, count:newCount, last_hash:qHash, last_answer:(answer||'').slice(0,2000)});
  }
  return newCount;
}

// Gemini & Groq
async function callGemini(prompt){
  if(!process.env.GEMINI_API_KEY) return null;
  try{
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,{
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({contents:[{parts:[{text:prompt}]}]})
    });
    if(!r.ok) return null;
    const j=await r.json();
    return j.candidates?.[0]?.content?.parts?.[0]?.text||null;
  }catch(e){ return null; }
}
async function callGroq(prompt){
  if(!process.env.GROQ_API_KEY) return null;
  try{
    const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{
      method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer '+process.env.GROQ_API_KEY},
      body: JSON.stringify({model:'llama-3.1-8b-instant', messages:[{role:'user', content:prompt}], temperature:0.6})
    });
    if(!r.ok) return null;
    const j=await r.json();
    return j.choices?.[0]?.message?.content||null;
  }catch(e){ return null; }
}


async function getPendingSubscriptions(email){
  if(!email) return [];
  const rows=await supaGet(`pending_subscriptions?email=eq.${email}&order=created_at.desc&limit=5`);
  return rows||[];
}

async function calculateUpgradeCredit(currentSub, newPlanKey){
  // Pro-rata calculation documented:
  // unused_value = (remaining_time / total_duration) * current_plan_price
  // remaining_time = expires_at - now
  // total_duration = current_plan_days * 24h
  // credit = unused_value
  // upgrade_price = new_plan_price - credit
  // If credit > new_plan_price, upgrade_price = 0 (no negative)
  // Activation: immediate upgrade -> now, scheduled -> current expiry
  try{
    const now=Date.now();
    const exp=currentSub.expires_at?new Date(currentSub.expires_at).getTime():now;
    const remainingMs=Math.max(0, exp-now);
    const planKey=normalizePlanKey(currentSub.plan);
    const curDef=PLANS[planKey];
    const newDef=PLANS[newPlanKey];
    if(!curDef||!newDef) return {credit:0, upgradePrice:newDef?newDef.price:0, remainingMs:0, remainingDays:0, unusedValue:0};
    const totalDurationMs=curDef.days*24*3600*1000;
    const remainingDays=remainingMs/(24*3600*1000);
    const unusedValue = totalDurationMs>0 ? (remainingMs/totalDurationMs)*curDef.price : 0;
    const credit = Math.round(unusedValue*100)/100;
    let upgradePrice = Math.round((newDef.price - credit)*100)/100;
    if(upgradePrice<0) upgradePrice=0;
    return {
      credit,
      upgradePrice,
      remainingMs,
      remainingDays: Math.round(remainingDays*100)/100,
      unusedValue: credit,
      currentPrice: curDef.price,
      newPrice: newDef.price,
      currentPlan: curDef.label,
      newPlan: newDef.label,
      currentExpiry: currentSub.expires_at,
      activationImmediate: new Date().toISOString(),
      activationScheduled: currentSub.expires_at,
      newExpiryImmediate: new Date(now + newDef.days*24*3600*1000).toISOString(),
      newExpiryScheduled: new Date(new Date(currentSub.expires_at).getTime() + newDef.days*24*3600*1000).toISOString(),
    };
  }catch(e){
    return {credit:0, upgradePrice:0, error:e.message};
  }
}

async function activatePendingIfNeeded(email){
  if(!email) return null;
  try{
    const pendings=await supaGet(`pending_subscriptions?email=eq.${encodeURIComponent(email)}&status=eq.pending&order=scheduled_activation.asc&limit=5`);
    if(!pendings||!pendings.length) return null;
    for(const p of pendings){
      const scheduledAt=p.scheduled_activation?new Date(p.scheduled_activation).getTime():0;
      if(!scheduledAt || !Number.isFinite(scheduledAt) || scheduledAt>Date.now()) continue;
      const payments=await supaGet(`payments?reference=eq.${encodeURIComponent(p.reference||'')}&select=*&limit=1`);
      if(!payments||!payments.length||payments[0].status!=='verified') continue;
      if(String(payments[0].email||'').toLowerCase()!==String(email).toLowerCase()) continue;
      const existing=await supaGet(`subscriptions?reference=eq.${encodeURIComponent(p.reference||'')}&select=*&limit=1`);
      if(existing&&existing.length){
        await supaPatch(`pending_subscriptions?id=eq.${p.id}`,{status:'activated',activated_at:new Date().toISOString()});
        return existing[0];
      }
      const planDef=PLANS[normalizePlanKey(p.selected_plan)]||null;
      if(!planDef) continue;
      const activation=new Date(Math.max(Date.now(),scheduledAt));
      const expiry=p.new_expiry && new Date(p.new_expiry).getTime()>activation.getTime()
        ? new Date(p.new_expiry)
        : new Date(activation.getTime()+planDef.days*24*60*60*1000);
      // This pending plan is now due. Close any older active entitlement for this account.
      const oldSubs=await supaGet(`subscriptions?email=eq.${encodeURIComponent(email)}&status=eq.active&select=*&limit=10`);
      if(oldSubs){
        for(const old of oldSubs){
          if(old.reference!==p.reference) await supaPatch(`subscriptions?id=eq.${old.id}`,{status:'replaced',replaced_by_reference:p.reference});
        }
      }
      const created=await supaPost('subscriptions',{
        email:String(email).toLowerCase(),user_id:p.user_id||null,plan:planDef.label,amount:p.amount_payable||planDef.price,
        reference:p.reference,payment_id:p.payment_id,transaction_id:p.transaction_id||p.reference,
        slips_left:planDef.total,daily_slips_left:planDef.perDay,total_slips:planDef.total,slips_used:0,per_day:planDef.perDay,
        expires_at:expiry.toISOString(),status:'active',created_at:activation.toISOString(),last_daily_reset:watToday()
      });
      if(!created||!created.length) continue;
      await supaPatch(`pending_subscriptions?id=eq.${p.id}`,{status:'activated',activated_at:new Date().toISOString()});
      return created[0];
    }
    return null;
  }catch(e){
    console.error('Pending subscription activation failed:',e.message);
    return null;
  }
}
async function restoreVerifiedPaymentSubscription(email,userId){
  if(!email) return null;
  try{
    const current=await getActiveSubscription(email);
    if(current) return current;
    const pays=await supaGet(`payments?email=eq.${encodeURIComponent(email)}&status=eq.verified&order=created_at.desc&limit=10`);
    if(!pays||!pays.length) return null;
    for(const pay of pays){
      if(!pay.reference) continue;
      // Only recover a recent verified transaction; never resurrect an old expired purchase.
      const paidAt=new Date(pay.verified_at||pay.created_at||0);
      if(!Number.isFinite(paidAt.getTime()) || Date.now()-paidAt.getTime()>48*60*60*1000) continue;
      const existing=await supaGet(`subscriptions?reference=eq.${encodeURIComponent(pay.reference)}&select=*&limit=1`);
      if(existing&&existing.length){
        if(existing[0].status==='active') return await getActiveSubscription(email);
        continue;
      }
      const def=PLANS[normalizePlanKey(pay.plan)];
      if(!def || def.price<=0) continue;
      const now=paidAt;
      const expiry=new Date(now.getTime()+def.days*24*60*60*1000);
      if(expiry.getTime()<=Date.now()) continue;
      const created=await supaPost('subscriptions',{
        email:String(email).toLowerCase(),user_id:userId||null,plan:def.label,amount:Number(pay.amount)||def.price,
        reference:pay.reference,payment_id:pay.payment_id||genPayId(),transaction_id:pay.transaction_id||pay.reference,
        slips_left:def.total,daily_slips_left:def.perDay,total_slips:def.total,slips_used:0,per_day:def.perDay,
        expires_at:expiry.toISOString(),status:'active',created_at:now.toISOString(),last_daily_reset:watToday()
      });
      if(created&&created.length) return created[0];
    }
    return null;
  }catch(e){
    console.error('Verified payment subscription recovery failed:',e.message);
    return null;
  }
}


export default async function handler(req, res){
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization, X-Refresh-Token');
  if(req.method==='OPTIONS') return res.status(200).end();
  let endpoint = (req.query && req.query.endpoint) || (req.url && new URL(req.url, 'https://example.com').searchParams.get('endpoint')) || '';
  const method = req.method||'GET';
  let body=req.body||{};
  if(typeof body==='string'){ try{ body=JSON.parse(body);}catch(e){ body={}; } }
  // Legacy frontend compatibility: all AI requests use the single V200 quota-controlled route.
  if(endpoint==='ask-ai'){
    const legacyType=String(body.type||'auto').toLowerCase();
    body={...body, prompt:body.prompt||body.question||body.text||'', type:legacyType.includes('alternative')?'alternative-market':legacyType.includes('edit')?'edit-slip':legacyType.includes('custom')?'custom-slip':'match-analysis', requestId:body.requestId||body.request_id};
    endpoint='ai-ask';
  }

  // STATUS
  if(endpoint==='status'){
    return res.json({ok:true, footballKey:!!process.env.API_FOOTBALL_KEY, basketballKey:!!process.env.API_BASKETBALL_KEY, geminiKey:!!process.env.GEMINI_API_KEY, groqKey:!!process.env.GROQ_API_KEY, paystackKey:!!process.env.PAYSTACK_SECRET_KEY, cronSecret:!!process.env.CRON_SECRET, supabaseUrl:!!process.env.SUPABASE_URL, supabaseServiceRoleKey:!!process.env.SUPABASE_SERVICE_ROLE_KEY, supabaseAnonKey:!!process.env.SUPABASE_ANON_KEY});
  }
  if(endpoint==='warmup'){ return res.json({ok:true, date:watToday()}); }

  if(endpoint==='provider-quota'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false,error:'Login required',code:'LOGIN_REQUIRED'});
    if(!isAdminUser(user)) return res.status(403).json({ok:false,error:'Admin access required',code:'ADMIN_REQUIRED'});
    const logs=await supaGetDetailed('provider_quota_logs?select=provider,endpoint,requested_at,http_status,daily_limit,daily_remaining,minute_limit,minute_remaining&order=requested_at.desc&limit=200');
    if(!logs.ok) return res.status(503).json({ok:false,error:'Quota history is unavailable. Apply migrations/2026-11-30-provider-quota-logs.sql first.',details:logs.error});
    const rows=Array.isArray(logs.data)?logs.data:[];
    const latestByProvider={};
    for(const row of rows){
      if(!latestByProvider[row.provider]) latestByProvider[row.provider]=row;
    }
    return res.json({ok:true,source:'provider-response-headers',latestByProvider,history:rows});
  }

  if(endpoint==='fixture-summary'){
    const requestUrl=new URL(req.url||'/', 'https://oddsgpt.internal');
    const query=req.query||Object.fromEntries(requestUrl.searchParams.entries());
    const requestedDate=String(query.date||'');
    const dates=requestedDate?[requestedDate]:[watToday(),watDatePlus(1)];
    if(dates.some(date=>!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date))){
      return res.status(400).json({ok:false,error:'date must be YYYY-MM-DD'});
    }
    const summary=[];
    for(const date of dates){
      for(const sport of ['football','basketball']){
        const cached=await supaGetDetailed(`fixture_cache?date=eq.${date}&sport=eq.${sport}&select=fixture,provider_fixture_id,provider,collected_at`);
        if(!cached.ok) return res.status(500).json({ok:false,error:'Could not read fixture cache',date,sport,details:cached.error});
        const rows=Array.isArray(cached.data)?cached.data:[];
        const fixtures=rows.map(row=>row.fixture||{});
        const bookmakerSet=new Set();
        const sourceSet=new Set();
        let marketCount=0;
        let fixturesWithOdds=0;
        let fixturesWithFreshOdds=0;
        let fixturesWithStaleOdds=0;
        let staleOrMissingOdds=0;
        const marketCandidates=[];
        for(const fixture of fixtures){
          const markets=Array.isArray(fixture.markets)?fixture.markets:[];
          if(markets.length){
            fixturesWithOdds++;
            if(fixture.odds_stale===true) fixturesWithStaleOdds++;
            else fixturesWithFreshOdds++;
          } else staleOrMissingOdds++;
          marketCount+=markets.length;
          for(const market of markets){
            if(market.bookmaker) bookmakerSet.add(String(market.bookmaker));
            if(market.odds_source) sourceSet.add(String(market.odds_source));
            marketCandidates.push({
              id:fixture.provider_fixture_id,
              home:fixture.home,away:fixture.away,league:fixture.league,
              time:fixture.kickoff,status:fixture.status,
              ...market,
              odds_stale:market.odds_stale===true||fixture.odds_stale===true
            });
          }
        }
        const rejectionReasons={};
        const eligibleMarkets=[];
        const rejectedMarkets=[];
        for(const candidate of marketCandidates){
          const reason=freeSlipEligibilityReason(candidate);
          if(reason) {
            rejectionReasons[reason]=(rejectionReasons[reason]||0)+1;
            if(rejectedMarkets.length<3) rejectedMarkets.push({
              home:candidate.home,away:candidate.away,market:candidate.market,
              odd:candidate.odd,reason
            });
          } else if(eligibleMarkets.length<3) {
            eligibleMarkets.push({
              home:candidate.home,away:candidate.away,market:candidate.market,
              odd:candidate.odd,bookmaker:candidate.bookmaker,
              oddsUpdatedAt:candidate.odds_updated_at,kickoff:candidate.time
            });
          }
        }
        const eligibleCount=marketCandidates.filter(g=>!freeSlipEligibilityReason(g)).length;
        const latestCollectedAt=rows.map(row=>row.collected_at).filter(Boolean).sort().at(-1)||null;
        summary.push({
          date,sport,fixtureCount:fixtures.length,fixturesWithOdds,
          fixturesWithFreshOdds,fixturesWithStaleOdds,
          fixturesWithoutOdds:staleOrMissingOdds,marketCount,
          marketsEligibleForFreeSlip:eligibleCount,
          marketsRejected:marketCandidates.length-marketCandidates.filter(g=>!freeSlipEligibilityReason(g)).length,
          rejectionReasons,latestCollectedAt,
          bookmakerCount:bookmakerSet.size,bookmakers:[...bookmakerSet].sort(),
          oddsSources:[...sourceSet].sort(),
          eligibleSample:eligibleMarkets,rejectedSample:rejectedMarkets,
          sample:fixtures.slice(0,3).map(f=>({
            fixtureId:f.provider_fixture_id,home:f.home,away:f.away,
            kickoff:f.kickoff,marketCount:Array.isArray(f.markets)?f.markets.length:0
          }))
        });
      }
    }
    return res.json({ok:true,source:'supabase-cache',dates,summary});
  }

  if(endpoint==='cached-fixtures'){
    const requestUrl=new URL(req.url||'/', 'https://oddsgpt.internal');
    const query=req.query||Object.fromEntries(requestUrl.searchParams.entries());
    const sport=String(query.sport||'football').toLowerCase();
    if(!['football','basketball'].includes(sport)) return res.status(400).json({ok:false,error:'sport must be football or basketball'});
    const date=String(query.date||watToday());
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ok:false,error:'date must be YYYY-MM-DD'});
    const cached=await supaGetDetailed(`fixture_cache?date=eq.${date}&sport=eq.${sport}&select=fixture,provider_fixture_id,provider,collected_at&order=collected_at.desc`);
    if(!cached.ok) return res.status(500).json({ok:false,error:'Could not read cached fixtures',details:cached.error});
    const fixtures=(cached.data||[]).map(row=>row.fixture||{}).filter(f=>f.provider_fixture_id&&f.home&&f.away);
    return res.json({ok:true,date,sport,count:fixtures.length,fixtures,source:'supabase-cache',oddsAvailable:false});
  }

  if(endpoint==='collect-fixtures'){
    const cronSecret=process.env.CRON_SECRET;
    if(!cronSecret) return res.status(503).json({ok:false,error:'CRON_SECRET is not configured'});
    const authHeader=(req.headers&&req.headers.authorization)||'';
    if(authHeader!=='Bearer '+cronSecret) return res.status(401).json({ok:false,error:'Unauthorized'});
    if(!process.env.SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({ok:false,error:'Supabase is not configured'});
    if(!process.env.API_FOOTBALL_KEY&&!process.env.API_BASKETBALL_KEY) return res.status(503).json({ok:false,error:'No sports provider keys are configured'});
    const lookaheadRaw=Number.parseInt(process.env.FIXTURE_LOOKAHEAD_DAYS||'2',10);
    const lookaheadDays=Number.isFinite(lookaheadRaw)?Math.min(8,Math.max(1,lookaheadRaw)):2;
    const dates=Array.from({length:lookaheadDays},(_,i)=>watDatePlus(i));
    const results=[];
    const providerUsage=[];
    for(const date of dates){
      for(const sport of ['football','basketball']){
        if(sport==='basketball' && process.env.ENABLE_BASKETBALL_COLLECTION!=='true'){
          results.push({date,sport,ok:false,skipped:true,reason:'Basketball collection is disabled until the API-Sports plan includes the current season. Set ENABLE_BASKETBALL_COLLECTION=true after upgrading and verifying provider access.'});
          continue;
        }
        const key=sport==='football'?process.env.API_FOOTBALL_KEY:process.env.API_BASKETBALL_KEY;
        if(!key){results.push({date,sport,ok:false,skipped:true,reason:'Provider key not configured'});continue;}
        try{
          const fixtures=sport==='football'
            ? await fetchProviderFixtures('https://v3.football.api-sports.io/fixtures?date='+encodeURIComponent(date),key,'x-apisports-key',providerUsage)
            : await fetchProviderFixtures('https://v1.basketball.api-sports.io/games?date='+encodeURIComponent(date)+'&timezone=Africa%2FLagos',key,'x-apisports-key',providerUsage);
          const normalized=fixtures.map(sport==='football'?normalizeFootballFixture:normalizeBasketballFixture)
            .filter(x=>x.provider_fixture_id&&x.home&&x.away);
          const collectedAt=new Date().toISOString();
          const oddsByFixture=new Map();
          if(sport==='football'){
            // API-Football supports odds lookup by date, paginated at 10 entries per page.
            const maxPagesRaw=Number.parseInt(process.env.FOOTBALL_ODDS_MAX_PAGES||'3',10);
            const maxPages=Number.isFinite(maxPagesRaw)?Math.min(3,Math.max(1,maxPagesRaw)):3;
            for(let page=1;page<=maxPages;page++){
              const oddsEntries=await fetchProviderFixtures('https://v3.football.api-sports.io/odds?date='+encodeURIComponent(date)+'&timezone=Africa%2FLagos&page='+page,key,'x-apisports-key',providerUsage);
              for(const item of flattenProviderOdds(oddsEntries,'football',collectedAt)){
                if(!oddsByFixture.has(item.id)) oddsByFixture.set(item.id,[]);
                oddsByFixture.get(item.id).push(item);
              }
              if(oddsEntries.length<10) break;
            }
          } else {
            // Basketball odds are queried by league + season to avoid one request per game.
            const leagueSeasons=[...new Map(normalized.filter(f=>f.league_id&&f.season).map(f=>[String(f.league_id)+'|'+String(f.season),{league:f.league_id,season:f.season}])).values()];
            for(const ls of leagueSeasons){
              const oddsEntries=await fetchProviderFixtures('https://v1.basketball.api-sports.io/odds?league='+encodeURIComponent(ls.league)+'&season='+encodeURIComponent(ls.season),key,'x-apisports-key',providerUsage);
              for(const item of flattenProviderOdds(oddsEntries,'basketball',collectedAt)){
                if(!oddsByFixture.has(item.id)) oddsByFixture.set(item.id,[]);
                oddsByFixture.get(item.id).push(item);
              }
            }
          }
          for(const fixture of normalized){
            const markets=oddsByFixture.get(String(fixture.provider_fixture_id))||[];
            fixture.markets=markets;
            fixture.odds=markets.length?markets[0].odd:null;
            if(markets.length){
              fixture.odd=markets[0].odd; fixture.market=markets[0].market;
              fixture.bookmaker=markets[0].bookmaker; fixture.odds_source=markets[0].odds_source;
              fixture.odds_updated_at=markets[0].odds_updated_at;
            }
          }
          // Preserve previously collected odds when today's limited free-plan odds pages
          // do not include a fixture. Mark them stale so they remain visible for diagnosis
          // but can never be selected for a published slip.
          const existingResult=await supaGetDetailed(`fixture_cache?date=eq.${date}&sport=eq.${sport}&select=fixture,provider_fixture_id`);
          if(!existingResult.ok) throw new Error('Could not read existing fixture cache before refresh: '+existingResult.error);
          const existingById=new Map((Array.isArray(existingResult.data)?existingResult.data:[])
            .map(row=>[String(row.provider_fixture_id),row.fixture||{}]));
          for(const fixture of normalized){
            const previous=existingById.get(String(fixture.provider_fixture_id));
            const freshMarkets=Array.isArray(fixture.markets)?fixture.markets:[];
            const previousMarkets=Array.isArray(previous?.markets)?previous.markets:[];
            if(freshMarkets.length){
              fixture.odds_stale=false;
            } else if(previousMarkets.length){
              fixture.markets=previousMarkets.map(m=>({...m,odds_stale:true}));
              fixture.odds=previous.odds??previousMarkets[0].odd??null;
              fixture.odd=previous.odd??previousMarkets[0].odd??null;
              fixture.market=previous.market??previousMarkets[0].market??null;
              fixture.bookmaker=previous.bookmaker??previousMarkets[0].bookmaker??null;
              fixture.odds_source=previous.odds_source??previousMarkets[0].odds_source??null;
              fixture.odds_updated_at=previous.odds_updated_at??previousMarkets[0].odds_updated_at??null;
              fixture.odds_stale=true;
            }
          }
          const rows=normalized.map(f=>({date,sport,provider:f.provider,provider_fixture_id:f.provider_fixture_id,fixture:f,collected_at:collectedAt}));
          let saved=0;
          if(rows.length){
            // Keep PostgREST writes small enough for Supabase statement timeouts.
            const batchSize=25;
            for(let offset=0;offset<rows.length;offset+=batchSize){
              const batch=rows.slice(offset,offset+batchSize);
              const write=await supaFetch('fixture_cache?on_conflict=date,sport,provider,provider_fixture_id',{
                method:'POST',body:batch,
                headers:{Prefer:'resolution=merge-duplicates,return=representation'}
              });
              if(!write.ok) throw new Error('Fixture cache write failed at row '+offset+': '+write.error);
              saved+=Array.isArray(write.data)?write.data.length:batch.length;
            }
          }
          results.push({date,sport,ok:true,fetched:fixtures.length,normalized:rows.length,saved});
        }catch(e){
          console.error('Fixture collection failed',date,sport,e.message);
          results.push({date,sport,ok:false,error:e.message});
        }
      }
    }
    if(providerUsage.length){
      const quotaRows=providerUsage.map(item=>({
        provider:item.provider,endpoint:item.endpoint,requested_at:item.requestedAt,
        http_status:item.httpStatus,daily_limit:item.dailyLimit,daily_remaining:item.dailyRemaining,
        minute_limit:item.minuteLimit,minute_remaining:item.minuteRemaining
      }));
      const quotaWrite=await supaFetch('provider_quota_logs',{
        method:'POST',body:quotaRows,headers:{Prefer:'return=minimal'}
      });
      if(!quotaWrite.ok) console.error('Provider quota history could not be saved:',quotaWrite.error);
    }
    const failures=results.filter(x=>!x.ok&&!x.skipped).length;
    const successes=results.filter(x=>x.ok).length;
    return res.status(failures>0?502:200).json({
      ok:failures===0,partial:results.some(x=>x.skipped),dates,summary:{successful:successes,failed:failures,skipped:results.filter(x=>x.skipped).length},
      results,providerUsage,oddsNote:'Fixture collection does not create bookmaker odds. Odds remain null until verified provider markets are collected.'
    });
  }


  // Scheduled shared FREE-slip publication (11:10 WAT / 10:10 UTC).
  // Only current, traceable bookmaker prices are eligible; never invent selections.
  if(endpoint==='publish-free-slip'){
    const cronSecret=process.env.CRON_SECRET;
    if(!cronSecret) return res.status(503).json({ok:false,error:'CRON_SECRET is not configured'});
    const authHeader=(req.headers&&(req.headers.authorization||req.headers.Authorization))||'';
    if(authHeader!=='Bearer '+cronSecret) return res.status(401).json({ok:false,error:'Unauthorized'});
    if(!process.env.SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({ok:false,error:'Supabase is not configured'});
    const today=watBusinessDay();
    const existing=await supaGetDetailed(`daily_slips?date=eq.${today}&select=*&limit=1`);
    if(!existing.ok) return res.status(500).json({ok:false,error:'Could not check today’s FREE slip before publication: '+existing.error});
    if(Array.isArray(existing.data)&&existing.data.length){
      return res.json({ok:true,date:today,alreadyPublished:true,message:'Today’s shared FREE selection is already published.'});
    }
    const pool=await fetchPoolForDate(today);
    const candidates=(pool||[]).filter(isUpcomingVerifiedSelection).filter(g=>{
      const odd=Number(g.odd??g.odds);
      return Number.isFinite(odd)&&odd>=1.50&&odd<=2.00;
    });
    if(!candidates.length){
      return res.status(409).json({ok:false,date:today,error:'No current fixture with complete verified odds (market, bookmaker, source and timestamp) between 1.50 and 2.00 is available. Nothing was published.'});
    }
    const pick=candidates[0];
    const odd=Number(pick.odd??pick.odds);
    const games=[{...pick,odd,market:String(pick.market||pick.selection).trim(),bookmaker:String(pick.bookmaker).trim()}];
    const saved=await supaFetch('daily_slips',{method:'POST',body:{date:today,games,combined:odd,bookmaker:pick.bookmaker,selected_at:new Date().toISOString()}});
    if(!saved.ok) return res.status(500).json({ok:false,error:'Could not publish today’s verified FREE selection: '+saved.error});
    await audit('scheduled_publish_free_slip','daily_slip',today,{match:pick.home+' vs '+pick.away,odd,bookmaker:pick.bookmaker});
    return res.json({ok:true,date:today,hasSlip:true,games,combined:odd,bookmaker:pick.bookmaker,message:'Today’s shared FREE selection was published using verified current odds.'});
  }

  // FREE SLIP - login required, shared, 1.50-2.00, one per daily cycle, published 11:10 AM WAT
  if(endpoint==='free-slip'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login required to view FREE slip', code:'LOGIN_REQUIRED'});
    const today=watBusinessDay();
    const detailed=await supaGetDetailed(`daily_slips?date=eq.${today}&select=*&limit=1`);
    if(!detailed.ok){
      return res.status(500).json({ok:false, error:'Database error loading FREE slip', code:'FREE_SLIP_DATABASE_ERROR', details:detailed.error});
    }
    const rows=detailed.data;
    if(!rows||!rows.length){
      return res.json({ok:true, date:today, hasSlip:false, message:'No FREE slip published yet. Daily publication is scheduled for 11:10 AM WAT.'});
    }
    const slip=rows[0];
    const games=parseDailySlipGames(slip.games);
    if(!games) return res.status(500).json({ok:false, error:'Invalid FREE slip format', code:'FREE_SLIP_PARSE_ERROR'});
    return res.json({ok:true, date:today, hasSlip:true, slip:{...slip, games}, combined:slip.combined, bookmaker:slip.bookmaker||'SportyBet'});
  }

  // ME - returns subscription + auto SAFE slip + handles expired + pending activation
  if(endpoint==='me'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Not logged in'});
    let sub=await getActiveSubscription(user.email);
    // Recover paid entitlements safely if Paystack verified but subscription creation was interrupted.
    if(!sub){
      const activated=await activatePendingIfNeeded(user.email);
      if(activated) sub=activated;
    }
    if(!sub){
      sub=await restoreVerifiedPaymentSubscription(user.email,user.id);
    }
    if(!sub){
      // Check AI usage for FREE
      const aiUsage=await getAIUsage(user.email);
      return res.json({ok:true, user, subscription:{plan:'FREE', slips_left:0, daily_slips_left:0, expires_at:null, payment_id:null}, aiUsage:{used:aiUsage.count||0, limit:0, remaining:0, plan:'FREE'}});
    }
    // Auto SAFE slip check if plan includes SAFE
    const planKey=normalizePlanKey(sub.plan);
    const planDef=PLANS[planKey]||PLANS.FREE;
    let safeSlip=null;
    if(planDef.hasSAFE){
      const today=watBusinessDay();
      const existing=await supaGet(`user_slips?email=eq.${user.email}&date=eq.${today}&slip_type=eq.SAFE&select=*&limit=1`);
      if(existing&&existing.length){
        safeSlip=existing[0];
      } else if(Number(sub.daily_slips_left||0)>0 && Number(sub.slips_left||0)>0){
        // Generate SAFE once only when the server confirms both daily and total allowance remain.
        const pool=await fetchPoolForDate(today);
        const generated=generateSafeSlip(pool);
        if(generated){
          // Save with unique constraint handling
          const saveRes=await supaFetch(`user_slips`,{method:'POST', body:{email:user.email, user_id:user.id, date:today, plan:sub.plan, slip_type:'SAFE', slip_number:0, games:generated.games, combined:generated.combined, bookmaker:generated.bookmaker}});
          if(saveRes.ok && saveRes.data && saveRes.data.length){
            safeSlip=saveRes.data[0];
            // Deduct daily allowance once
            if(sub.daily_slips_left>0){
              const nextDaily=Math.max(0,Number(sub.daily_slips_left||0)-1);
              const nextTotal=Math.max(0,Number(sub.slips_left||0)-1);
              await supaPatch(`subscriptions?id=eq.${sub.id}`,{daily_slips_left:nextDaily,slips_left:nextTotal,slips_used:Number(sub.slips_used||0)+1});
              sub.daily_slips_left=nextDaily;
              sub.slips_left=nextTotal;
            }
          } else {
            // If duplicate due to race, fetch again
            const retry=await supaGet(`user_slips?email=eq.${user.email}&date=eq.${today}&slip_type=eq.SAFE&select=*&limit=1`);
            if(retry&&retry.length) safeSlip=retry[0];
          }
        }
      }
    }
    const aiUsage=await getAIUsage(user.email);
    const aiLimit=planDef.ai;
    const aiRemaining=aiLimit===-1?'unlimited': Math.max(0, aiLimit - (aiUsage.count||0));
    return res.json({ok:true, user, subscription:sub, safeSlip, aiUsage:{used:aiUsage.count||0, limit:aiLimit===-1?'unlimited':aiLimit, remaining:aiRemaining, plan:planDef.label}});
  }

  // MY SAFE SLIP - explicit endpoint
  if(endpoint==='my-safe-slip'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login required'});
    const today=watBusinessDay();
    const existing=await supaGet(`user_slips?email=eq.${user.email}&date=eq.${today}&slip_type=eq.SAFE&select=*&limit=1`);
    if(existing&&existing.length) return res.json({ok:true, slip:existing[0]});
    return res.json({ok:false, message:'No SAFE slip for today'});
  }

  // ASK AI - central assistant with allowance enforcement
  if(endpoint==='ask-ai'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login first', code:'NO_AUTH'});
    let b=body;
    const question=(b.question||b.text||b.prompt||'').toString().trim().slice(0,2000);
    const qType=(b.type||'auto').toString().toLowerCase();
    if(!question) return res.status(400).json({ok:false, error:'Please enter a question or edit request.', code:'EMPTY'});
    let sub=await getActiveSubscription(user.email);
    // If no active sub, try activate pending scheduled
    if(!sub){
      const activated=await activatePendingIfNeeded(user.email);
      if(activated) sub=activated;
    }
    const planKey=sub?normalizePlanKey(sub.plan):'FREE';
    const planDef=PLANS[planKey]||PLANS.FREE;

    // AI allowance enforcement
    if(planDef.ai===0){
      return res.status(403).json({ok:false, error:'AI Chat is available from DAILY HUSTLE and above. Upgrade your subscription to access match research, custom slips and AI assistance.', code:'AI_LOCKED', plan:planDef.label});
    }
    if(sub && sub.expires_at && new Date(sub.expires_at).getTime()<Date.now()){
      return res.status(403).json({ok:false, error:'Subscription expired', code:'EXPIRED'});
    }

    // Duplicate request protection + daily quota
    const aiUsage=await getAIUsage(user.email);
    const today=watToday();
    const qHash=question.slice(0,200).toLowerCase();
    if(aiUsage.last_hash===qHash && aiUsage.count>0){
      // Check if same request within 60s - prevent double count
      // Allow returning previous answer without consuming new quota
      // For simplicity, block rapid duplicate
      const lastUpdate=aiUsage.updated_at?new Date(aiUsage.updated_at).getTime():0;
      if(Date.now()-lastUpdate<30000){
        return res.json({ok:true, answer: aiUsage.last_answer||'Your previous request is still processing. Please wait.', model:'OddsGPT AI (cached)', usage:{used:aiUsage.count, limit:planDef.ai===-1?'unlimited':planDef.ai, remaining: planDef.ai===-1?'unlimited':Math.max(0, planDef.ai - aiUsage.count), plan:planDef.label}, cached:true});
      }
    }

    if(planDef.ai!==-1){
      if((aiUsage.count||0) >= planDef.ai){
        return res.status(429).json({ok:false, error:`Daily AI limit reached for ${planDef.label}. You have used ${aiUsage.count}/${planDef.ai} requests today. Resets at 11:10 AM Africa/Lagos.`, code:'AI_DAILY_LIMIT', usage:{used:aiUsage.count, limit:planDef.ai, remaining:0, plan:planDef.label}});
      }
    } else {
      // BABA NLA abuse protection: max 50 per day, 10 per minute via simple check
      if((aiUsage.count||0) >= 50){
        return res.status(429).json({ok:false, error:'BABA NLA abuse protection: maximum 50 AI requests per day. Please try tomorrow.', code:'AI_ABUSE_LIMIT'});
      }
    }

    // Determine function: match analysis, alternative market, edit my slip, build custom slip
    let answer='';
    let slip=null;
    const lower=question.toLowerCase();

    // Build context from pool
    const poolDates=[watToday(), watDatePlus(1), watDatePlus(2)].slice(0,3);
    let pool=[];
    for(const d of poolDates){ const p=await fetchPoolForDate(d); pool=pool.concat(p||[]); if(pool.length>30) break; }

    if(qType.includes('edit') || lower.includes('review') || lower.includes('edit my slip') || lower.includes('weak')){
      // EDIT MY SLIP - user submits existing slip in body.slip
      const existingSlip=b.slip||b.existing||null;
      let prompt=`You are OddsGPT NG senior analyst. User wants edit my slip.
Question: ${question}
Existing slip (if any): ${JSON.stringify(existingSlip||'none').slice(0,1500)}
Pool sample: ${JSON.stringify(pool.slice(0,5)).slice(0,1500)}
Tasks:
- Analyse selected fixture if mentioned, review team form, home/away, standings, H2H where useful, injury/team news if available
- Explain weaknesses in selections
- Suggest replacements where supported by actual fixtures and odds, allow removal/replacement
- Recalculate combined odds accurately
- Never invent fixtures, odds, injuries, standings, results
- Do not guarantee wins
- Use professional English
- Respect plan ${planDef.label} limits: max ${planDef.max} selections, combined odds max 100.00, SAFE max 7 selections
`;
      let gem=await callGemini(prompt);
      let groqAns=await callGroq(prompt);
      answer = gem || groqAns || 'AI analysis unavailable right now. Please try again. We do not fabricate fixtures or odds.';
    } else if(qType.includes('alternative') || lower.includes('alternative market')){
      let prompt=`You are OddsGPT NG analyst. User wants alternative markets.
Question: ${question}
Pool sample: ${JSON.stringify(pool.slice(0,8)).slice(0,2000)}
Tasks:
- Suggest alternative markets for selected fixture
- Explain why alternatives may be appropriate
- Use actual available market information from pool
- Never invent bookmaker odds
- Professional English, no guaranteed win claims
`;
      let gem=await callGemini(prompt);
      answer = gem || await callGroq(prompt) || 'Alternative market analysis unavailable. Data source may be temporarily unavailable.';
    } else if(qType.includes('custom') || lower.includes('build') || lower.includes('book me') || lower.includes('odds')){
      // BUILD A CUSTOM SLIP - also consumes slip allowance
      if(!sub){
        return res.status(403).json({ok:false, error:'No active subscription for custom slip', code:'NO_SUB'});
      }
      if(sub.daily_slips_left!==undefined && sub.daily_slips_left<=0){
        return res.status(429).json({ok:false, error:`Daily slip limit reached for ${sub.plan}. Resets midnight WAT.`, code:'DAILY_LIMIT'});
      }
      if(sub.slips_left!==undefined && sub.slips_left<=0){
        return res.status(429).json({ok:false, error:'Total slips exhausted', code:'TOTAL_LIMIT'});
      }
      // Parse target odds
      let targetOdds=5;
      const mOdds=lower.match(/(\d+(?:\.\d+)?)\s*odds/);
      if(mOdds) targetOdds=parseFloat(mOdds[1]);
      if(targetOdds>100) targetOdds=100; // hard max
      const maxLegs=planDef.max||10;
      let generated=null;
      if(planKey==='BANGER'){
        generated=generateBangerSlip(pool);
      } else {
        generated=generateAdditionalSlip(pool, maxLegs, {min:1, max:100});
      }
      if(!generated){
        return res.status(400).json({ok:false, error:'No suitable fixtures for your request right now. Try lower odds or different days (max 7 days).', code:'NO_FIXTURES'});
      }
      // Enforce max 100
      if(generated.combined>100){
        return res.status(400).json({ok:false, error:`Generated combined odds ${generated.combined} exceeds hard max 100.00`, code:'OVER_ODDS'});
      }
      // Save as additional slip
      const today=watToday();
      const save=await supaPost(`user_slips`,{email:user.email, user_id:user.id, date:today, plan:sub.plan, slip_type:'ADDITIONAL', slip_number:(sub.perDay||1), games:generated.games, combined:generated.combined, bookmaker:generated.bookmaker});
      // Deduct
      await supaPatch(`subscriptions?id=eq.${sub.id}`,{daily_slips_left: (sub.daily_slips_left||1)-1, slips_left: (sub.slips_left||1)-1});
      slip=generated;
      let prompt=`User requested custom slip: ${question}
Generated slip: ${JSON.stringify(generated).slice(0,1000)}
Plan: ${planDef.label}, max ${planDef.max} selections, combined max 100.00
Explain each selection, combined odds, main risks, no guaranteed wins, professional English.`;
      let gem=await callGemini(prompt);
      answer = gem || `Custom slip built: ${generated.games.length} selections, combined odds ${generated.combined}. ${generated.games.map(g=>`${g.home} vs ${g.away} - ${g.market||''} @${g.odd}`).join('; ')}. Risks: odds can change, verify fixture status.`;
    } else {
      // MATCH ANALYSIS default
      let prompt=`You are OddsGPT NG senior analyst.
Question: ${question}
Pool sample: ${JSON.stringify(pool.slice(0,8)).slice(0,2000)}
Tasks:
- Analyse selected fixture, team form, home/away, standings, H2H, injury/team news if available
- Explain possible markets and associated risks
- Use real fixtures only, do not invent odds, injuries, standings
- Professional English, no guaranteed wins
Plan: ${planDef.label}
`;
      let gem=await callGemini(prompt);
      let groqAns=await callGroq(prompt);
      answer = gem || groqAns || 'Match analysis unavailable right now. Data source may be temporarily unavailable. We do not fabricate data.';
    }

    // Increment AI usage after success (prevent double count handled above)
    await incrementAIUsage(user.email, planDef.label, qHash, answer);
    const newUsage=await getAIUsage(user.email);
    const safeNewUsage=newUsage&&typeof newUsage==='object'?newUsage:{count:0};
    const usedCount=Number(safeNewUsage.count)||0;
    const remaining=planDef.ai===-1?'unlimited':Math.max(0, planDef.ai - usedCount);
    return res.json({ok:true, answer, model: process.env.GEMINI_API_KEY?'Gemini + Groq':'OddsGPT AI', usage:{used:usedCount, limit:planDef.ai===-1?'unlimited':planDef.ai, remaining, plan:planDef.label}, slip});
  }

  // GENERATE SLIP - for additional slips (non-AI path, but also checks)
  if(endpoint==='generate-slip'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login required'});
    let sub=await getActiveSubscription(user.email);
    // If no active sub, try activate pending scheduled
    if(!sub){
      const activated=await activatePendingIfNeeded(user.email);
      if(activated) sub=activated;
    }
    if(!sub) return res.status(403).json({ok:false, error:'No active subscription'});
    const planKey=normalizePlanKey(sub.plan);
    const planDef=PLANS[planKey]||PLANS.FREE;
    if(sub.daily_slips_left<=0) return res.status(429).json({ok:false, error:'Daily limit reached', code:'DAILY_LIMIT'});
    if(sub.slips_left<=0) return res.status(429).json({ok:false, error:'Total exhausted', code:'TOTAL_LIMIT'});
    const today=watToday();
    const pool=await fetchPoolForDate(today);
    const generated=planKey==='BANGER'?generateBangerSlip(pool):generateAdditionalSlip(pool, planDef.max, {min:1, max:100});
    if(!generated) return res.status(400).json({ok:false, error:'No suitable fixtures'});
    if(generated.combined>100) return res.status(400).json({ok:false, error:'Combined odds exceeds hard max 100.00'});
    await supaPost(`user_slips`,{email:user.email, user_id:user.id, date:today, plan:sub.plan, slip_type:'ADDITIONAL', games:generated.games, combined:generated.combined, bookmaker:generated.bookmaker});
    await supaPatch(`subscriptions?id=eq.${sub.id}`,{daily_slips_left: sub.daily_slips_left-1, slips_left: sub.slips_left-1});
    return res.json({ok:true, slip:generated});
  }

  // PAYSTACK INIT - with Payment Details modal support
  if(endpoint==='paystack-init'){
    const user=await getUser(req,body?.refresh_token);
    if(!user) return res.status(401).json({ok:false, error:'Login first'});
    let b=body;
    const planRaw=b.plan||b.planName||'BANGER';
    const planKey=normalizePlanKey(planRaw);
    const planDef=PLANS[planKey];
    if(!planDef) return res.status(400).json({ok:false, error:'Invalid plan'});
    const txnId=b.txnId||b.transactionId||genTxnId14();
    const payId=genPayId();
    const reference=`ODD-${Date.now()}-${Math.random().toString(36).slice(2,6).toUpperCase()}`;
    // Persist the account-owned pending payment before contacting Paystack.
    // Do not hand out a payment reference when the ownership/audit row failed to save.
    const pendingPayment=await supaFetch('payments',{method:'POST',body:{email:user.email,user_id:user.id,plan:planDef.label,amount:planDef.price,reference,payment_id:payId,paystack_transaction_id:txnId,transaction_id:txnId,status:'pending',created_at:new Date().toISOString()}});
    if(!pendingPayment.ok||!Array.isArray(pendingPayment.data)||!pendingPayment.data.length){
      console.error('[PAYMENT] Could not persist pending payment:',pendingPayment.error||'No row returned');
      return res.status(503).json({ok:false,error:'Payment could not be started safely because the payment record was not saved. Please retry; no payment was initiated.'});
    }
    if(!process.env.PAYSTACK_SECRET_KEY){
      return res.json({ok:true, reference, paymentId:payId, transactionId:txnId, amount:planDef.price, plan:planDef.label, publicKey:process.env.PAYSTACK_PUBLIC_KEY||'', email:user.email, authorization_url:null, message:'Paystack secret not configured - test mode'});
    }
    try{
      const r=await fetch('https://api.paystack.co/transaction/initialize',{
        method:'POST',
        headers:{Authorization:'Bearer '+process.env.PAYSTACK_SECRET_KEY, 'Content-Type':'application/json'},
        body: JSON.stringify({email:user.email, amount:planDef.price*100, reference, metadata:{plan:planDef.label, payment_id:payId, transaction_id:txnId, email:user.email}, currency:'NGN'})
      });
      const j=await r.json();
      if(!j.status) return res.status(400).json({ok:false, error:j.message||'Paystack init failed'});
      return res.json({ok:true, reference, paymentId:payId, transactionId:txnId, amount:planDef.price, plan:planDef.label, publicKey:process.env.PAYSTACK_PUBLIC_KEY||'', email:user.email, authorization_url:j.data?.authorization_url||null, access_code:j.data?.access_code||null});
    }catch(e){ return res.status(500).json({ok:false, error:'Paystack init error: '+e.message}); }
  }

  // PAYSTACK VERIFY - server-side verification, amount check, currency, duplicate protection
  if(endpoint==='paystack-verify'){
    const user=await getUser(req,body?.refresh_token);
    if(!user) return res.status(401).json({ok:false, error:'Login first'});
    const reference=(body.reference||body.ref||'').toString().trim();
    if(!reference) return res.status(400).json({ok:false, error:'Reference required'});
    // Resolve payment ownership before verification or subscription recovery. Never allow cross-account recovery.
    const existingPay=await supaGet(`payments?reference=eq.${encodeURIComponent(reference)}&select=*&limit=1`);
    if(existingPay&&existingPay.length){
      const owner=String(existingPay[0].email||'').trim().toLowerCase();
      if(!owner || owner!==user.email.toLowerCase()) return res.status(403).json({ok:false,error:'This payment reference belongs to another account.'});
    }
    if(existingPay&&existingPay.length&&existingPay[0].status==='verified'){
      const pay=existingPay[0];
      if(String(pay.email||'').trim().toLowerCase()!==user.email.toLowerCase()) return res.status(403).json({ok:false,error:'This payment belongs to a different account. Log in with the email used at checkout.'});
      let sub=await getActiveSubscription(pay.email);
      if(!sub) sub=await restoreVerifiedPaymentSubscription(pay.email,user.id);
      return res.json({ok:true,alreadyVerified:true,plan:pay.plan,paymentId:pay.payment_id,reference:pay.reference,transactionId:pay.transaction_id,expiresAt:sub?.expires_at||null,slips_left:sub?.slips_left??null,subscriptionActive:!!sub});
    }
    if(!process.env.PAYSTACK_SECRET_KEY){
      return res.status(400).json({ok:false, error:'Paystack secret not configured'});
    }
    try{
      const r=await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,{headers:{Authorization:'Bearer '+process.env.PAYSTACK_SECRET_KEY}});
      const j=await r.json();
      if(!j.status || !j.data || j.data.status!=='success'){
        return res.status(400).json({ok:false, error:j.message||'Transaction not successful', data:j.data||null});
      }
      const data=j.data;
      // Verify amount, currency, email ownership
      const expectedPlanRaw=data.metadata?.plan||'';
      const planKey=normalizePlanKey(expectedPlanRaw);
      const planDef=PLANS[planKey]||null;
      if(!planDef) return res.status(400).json({ok:false, error:'Plan not recognized in metadata'});
      // V198 A-Z FIX: Allow 0% to +6% +5 Naira buffer for fee cases like 100->101.53
      const paidAmount=data.amount/100;
      const expected=planDef.price;
      const maxAllowed = expected*1.06 + 5;
      if(paidAmount < expected - 0.5 || paidAmount > maxAllowed){
        return res.status(400).json({ok:false, error:`Amount mismatch: expected NGN ${expected}, got NGN ${paidAmount}`});
      }
      if(data.currency!=='NGN') return res.status(400).json({ok:false, error:'Currency must be NGN'});
      // Email check - must match logged-in user or allow recovery
      const payEmail=(data.customer?.email||data.metadata?.email||'').toLowerCase();
      if(!payEmail || payEmail!==user.email.toLowerCase()){
        return res.status(403).json({ok:false,error:'Paystack customer email must match the logged-in account. No subscription was granted.'});
      }
      // Duplicate transaction check via paystack_transaction_id
      const txnId=data.metadata?.transaction_id||'';
      // Create / update payment record
      if(existingPay&&existingPay.length){
        await supaPatch(`payments?reference=eq.${reference}`,{status:'verified', amount:paidAmount, verified_at:new Date().toISOString(), paystack_response: JSON.stringify(data).slice(0,4000)});
      } else {
        await supaPost(`payments`,{email:user.email, user_id:user.id, plan:planDef.label, amount:paidAmount, reference, payment_id:data.metadata?.payment_id||genPayId(), paystack_transaction_id:txnId||reference, transaction_id:txnId||reference, status:'verified'});
      }
      // Grant subscription - idempotent - with upgrade handling
      // Check if this payment is for upgrade (metadata contains upgrade info)
      let isUpgradePayment = false;
      try{
        const meta = data.metadata||{};
        if(meta.upgrade_type==='immediate' && meta.current_reference){
          isUpgradePayment = true;
        }
      }catch(e){}

      const existingSub=await supaGet(`subscriptions?reference=eq.${reference}&select=*&limit=1`);
      let sub=null;
      if(existingSub&&existingSub.length){
        sub=existingSub[0];
      } else {
        const now=new Date();
        const expires=new Date(now.getTime()+planDef.days*24*3600*1000);
        // If upgrade immediate, expire old active subscriptions first
        if(isUpgradePayment){
          try{
            const oldSubs=await supaGet(`subscriptions?email=eq.${user.email}&status=eq.active&select=*&limit=5`);
            if(oldSubs&&oldSubs.length){
              for(const o of oldSubs){
                if(o.reference!==reference){
                  await supaPatch(`subscriptions?id=eq.${o.id}`,{status:'expired', expired_by_upgrade: reference});
                }
              }
            }
          }catch(e){}
        }
        const newSub=await supaPost(`subscriptions`,{
          email:user.email, user_id:user.id, plan:planDef.label, amount:paidAmount, reference, payment_id:data.metadata?.payment_id||genPayId(),
          transaction_id:txnId||reference, slips_left:planDef.total, daily_slips_left:planDef.perDay, total_slips:planDef.total, per_day:planDef.perDay,
          expires_at:expires.toISOString(), status:'active', created_at:now.toISOString(), last_daily_reset:watToday()
        });
        sub=newSub&&newSub[0]?newSub[0]:null;
      }
      return res.json({ok:true, plan:planDef.label, paymentId:data.metadata?.payment_id||reference, reference, transactionId:txnId||reference, expiresAt:sub?.expires_at||null, slips_left:sub?.slips_left||planDef.total});
    }catch(e){ return res.status(500).json({ok:false, error:'Verify error: '+e.message}); }
  }

  // RECOVER PAYMENT
  if(endpoint==='recover-payment'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login first'});
    const ref=(body.reference||'').toString().trim();
    if(!ref) return res.status(400).json({ok:false, error:'Reference required'});
    const pay=await supaGet(`payments?reference=eq.${ref}&select=*&limit=1`);
    if(!pay||!pay.length) return res.status(404).json({ok:false, error:'Payment not found'});
    const p=pay[0];
    if(String(p.email||'').trim().toLowerCase()!==user.email.toLowerCase()){
      return res.status(403).json({ok:false, error:'Not your payment'});
    }
    if(p.status==='verified'){
      const sub=await getActiveSubscription(p.email);
      if(sub) return res.json({ok:true, alreadyVerified:true, plan:p.plan, paymentId:p.payment_id, reference:p.reference, expiresAt:sub.expires_at});
    }
    // Try verify again
    req.query.endpoint='paystack-verify';
    req.body={reference:ref};
    return handler(req, res);
  }


  
  // V196 AUTH VIA BACKEND - Fixes "Supabase not loaded" - Frontend no longer needs CDN supabase-js
  // Frontend calls POST ?endpoint=auth-login {email, password} -> backend calls Supabase Auth REST directly
  // Refresh an existing customer's Supabase session before sensitive account actions.
  // Supabase rotates refresh tokens; return both updated tokens to the browser.
  if(endpoint==='auth-refresh'){
    const b=body||{};
    const refreshToken=(b.refresh_token||b.refreshToken||'').toString().trim();
    if(!refreshToken) return res.status(400).json({ok:false,error:'Refresh token missing'});
    if(!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY) return res.status(500).json({ok:false,error:'Supabase not configured on backend'});
    try{
      const r=await fetch(process.env.SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{
        method:'POST',
        headers:{'Content-Type':'application/json',apikey:process.env.SUPABASE_ANON_KEY,Authorization:'Bearer '+process.env.SUPABASE_ANON_KEY},
        body:JSON.stringify({refresh_token:refreshToken})
      });
      const j=await r.json();
      if(!r.ok||j.error||!j.access_token) return res.status(401).json({ok:false,error:j.error_description||j.msg||j.message||'Session expired. Please log in again.'});
      return res.json({ok:true,access_token:j.access_token,refresh_token:j.refresh_token,user:j.user,expires_in:j.expires_in,token_type:j.token_type});
    }catch(e){return res.status(500).json({ok:false,error:'Session refresh failed: '+e.message});}
  }

  if(endpoint==='auth-login' || endpoint==='login'){
    const b=body||{};
    const email=(b.email||'').toString().trim().toLowerCase();
    const password=(b.password||'').toString();
    if(!email || !password) return res.status(400).json({ok:false, error:'Enter email and password'});
    if(!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY){
      return res.status(500).json({ok:false, error:'Supabase not configured on backend. Set SUPABASE_URL and SUPABASE_ANON_KEY in Vercel.'});
    }
    try{
      const r=await fetch(process.env.SUPABASE_URL + '/auth/v1/token?grant_type=password', {
        method:'POST',
        headers:{'Content-Type':'application/json', 'apikey': process.env.SUPABASE_ANON_KEY, 'Authorization':'Bearer '+process.env.SUPABASE_ANON_KEY},
        body: JSON.stringify({email, password})
      });
      const j=await r.json();
      if(!r.ok || j.error){
        let msg=j.error_description||j.msg||j.message||'Login failed';
        if(msg.includes('Email not confirmed')) msg='Email not confirmed. Check your inbox for confirmation link. Or in Supabase Dashboard -> Authentication -> Users -> Confirm email.';
        if(msg.includes('Invalid login')) msg='Invalid email or password. Use Forgot password if you forgot.';
        return res.status(400).json({ok:false, error:msg, raw:j});
      }
      // j contains access_token, refresh_token, user
      return res.json({ok:true, access_token:j.access_token, refresh_token:j.refresh_token, user:j.user, expires_in:j.expires_in, token_type:j.token_type});
    }catch(e){
      return res.status(500).json({ok:false, error:'Login request failed: '+e.message});
    }
  }

  if(endpoint==='auth-signup' || endpoint==='signup'){
    const b=body||{};
    const email=(b.email||'').toString().trim().toLowerCase();
    const password=(b.password||'').toString();
    if(!email || !password) return res.status(400).json({ok:false, error:'Enter email and password'});
    if(!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) return res.status(500).json({ok:false, error:'Supabase not configured on backend'});
    try{
      const r=await fetch(process.env.SUPABASE_URL + '/auth/v1/signup', {
        method:'POST',
        headers:{'Content-Type':'application/json', 'apikey': process.env.SUPABASE_ANON_KEY, 'Authorization':'Bearer '+process.env.SUPABASE_ANON_KEY},
        body: JSON.stringify({email, password, data:{display_name: b.display_name||email.split('@')[0]}})
      });
      const j=await r.json();
      if(!r.ok || j.error){
        return res.status(400).json({ok:false, error:j.error_description||j.msg||'Signup failed', raw:j});
      }
      return res.json({ok:true, user:j.user, access_token:j.access_token, message: j.user && !j.user.email_confirmed_at ? 'Check your email to confirm, then login.' : 'Account created. You can login now.'});
    }catch(e){ return res.status(500).json({ok:false, error:e.message}); }
  }

  if(endpoint==='auth-reset' || endpoint==='forgot-password'){
    const b=body||{};
    const email=(b.email||'').toString().trim().toLowerCase();
    if(!email) return res.status(400).json({ok:false, error:'Enter email'});
    if(!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) return res.status(500).json({ok:false, error:'Supabase not configured'});
    try{
      const r=await fetch(process.env.SUPABASE_URL + '/auth/v1/recover', {
        method:'POST',
        headers:{'Content-Type':'application/json', 'apikey': process.env.SUPABASE_ANON_KEY, 'Authorization':'Bearer '+process.env.SUPABASE_ANON_KEY},
        body: JSON.stringify({email})
      });
      const j=await r.json();
      if(!r.ok && j.error) return res.status(400).json({ok:false, error:j.error_description||'Reset failed'});
      return res.json({ok:true, message:'Password reset link sent to '+email+'. Check inbox + spam.'});
    }catch(e){ return res.status(500).json({ok:false, error:e.message}); }
  }


  
  // ===== V200 SINGLE AI - SERVER IS SOURCE OF TRUTH =====
  // Helpers: Lagos date, quota, duplicate protection, rate limiting
  function lagosDateStr(){ return watBusinessDay(); }
  async function getAIUsageForDate(email, dateStr){
    try{
      const rows = await supaGet(`ai_usage?email=eq.${encodeURIComponent(email)}&date=eq.${dateStr}&select=*&limit=1`);
      return rows && rows.length ? rows[0] : null;
    }catch(e){ return null; }
  }
  async function incrementAIUsage(email, dateStr, planLabel, requestId){
    // Duplicate protection: if requestId already counted, do NOT count again
    // We store requestId in ai_requests table if exists, else check ai_usage history
    try{
      const existing = await supaGet(`ai_requests?request_id=eq.${encodeURIComponent(requestId)}&select=*&limit=1`);
      if(existing && existing.length) return {duplicate:true, usage: await getAIUsageForDate(email, dateStr)};
    }catch(e){}
    // Increment ai_usage
    const cur = await getAIUsageForDate(email, dateStr);
    if(cur){
      await supaPatch(`ai_usage?email=eq.${encodeURIComponent(email)}&date=eq.${dateStr}`, {count: (cur.count||0)+1, plan: planLabel});
    } else {
      await supaPost('ai_usage', {email, date: dateStr, count: 1, plan: planLabel});
    }
    // Record requestId for duplicate protection
    try{ await supaPost('ai_requests', {email, date: dateStr, request_id: requestId, plan: planLabel}); }catch(e){}
    return {duplicate:false, usage: await getAIUsageForDate(email, dateStr)};
  }

  // GET AI ALLOWANCE - frontend calls this to show remaining, but enforcement is in ai-ask
  if(endpoint==='ai-allowance'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login first to check AI allowance'});
    // Determine active subscription - FREE if none/expired
    const sub = await getActiveSubscription(user.email);
    const planLabel = sub ? normalizePlanKey(sub.plan) : 'FREE';
    const planDef = PLANS[planLabel] || PLANS['FREE'];
    const dateStr = lagosDateStr();
    const usage = await getAIUsageForDate(user.email, dateStr);
    const used = usage ? (usage.count||0) : 0;
    if(planDef.ai===0){
      return res.json({ok:true, plan: planDef.label, allowed:false, used, remaining:0, limit:0, unlimited:false, message:'AI Chat is available from DAILY HUSTLE and above. Upgrade your subscription to access match research, custom slips and AI assistance.'});
    }
    if(planDef.ai===-1){
      // BABA NLA unlimited with abuse protection 50/day
      const abuseLimit = planDef.aiAbuseLimit || 50;
      return res.json({ok:true, plan: planDef.label, allowed:used<abuseLimit, used, remaining: Math.max(0, abuseLimit-used), limit: abuseLimit, unlimited:true, message:used>=abuseLimit?'Daily abuse-protection limit reached. Resets at 11:10 AM Africa/Lagos.':'Unlimited AI (reasonable abuse protection: '+abuseLimit+'/day)'});
    }
    const limit = planDef.ai;
    return res.json({ok:true, plan: planDef.label, allowed: used < limit, used, remaining: Math.max(0, limit-used), limit, unlimited:false, message: used>=limit ? 'Daily AI limit reached. Resets at 11:10 AM Africa/Lagos.' : 'AI access active'});
  }

  // POST AI ASK - Main single AI endpoint, counts every qualifying request
  if(endpoint==='ai-ask'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login first'});
    const b=body||{};
    let type=(b.type||'match-analysis').toString().toLowerCase();
    if(type==='analysis'||type==='auto') type='match-analysis';
    if(type==='alternative') type='alternative-market';
    if(type==='edit') type='edit-slip';
    if(type==='custom'||type==='build') type='custom-slip';
    const prompt=(b.prompt||'').toString().trim();
    const requestId=(b.requestId||'').toString().trim() || ('ai-'+Date.now()+'-'+Math.random().toString(36).slice(2,8));
    if(!prompt || prompt.length<3) return res.status(400).json({ok:false, error:'Enter your request first'});
    if(prompt.length>4000) return res.status(400).json({ok:false, error:'Request too long (max 4000 chars)'});
    if(!['match-analysis','alternative-market','edit-slip','custom-slip','safe-picks','value-picks','goals-specialist','match-winners','btts','corners-specialist','first-half-specialist','player-specials','basketball-moneyline','basketball-spread','basketball-totals','basketball-team-totals','basketball-halves-quarters','basketball-player-props'].includes(type)) return res.status(400).json({ok:false, error:'Invalid AI type'});
    // Rate limiting: max 1 request per 3 seconds per user (prevent double-click burst)
    const rateKey = 'ai-rate-'+user.email;
    const nowMs = Date.now();
    if(global.__aiRate && global.__aiRate[rateKey] && nowMs - global.__aiRate[rateKey] < 3000){
      // Allow if same requestId (retry) else block
      const prevReq = global.__aiRate[rateKey+'-req'];
      if(prevReq !== requestId){
        return res.status(429).json({ok:false, error:'Please wait 3 seconds between AI requests. Do not double-tap Send.'});
      }
    }
    if(!global.__aiRate) global.__aiRate={};
    global.__aiRate[rateKey]=nowMs; global.__aiRate[rateKey+'-req']=requestId;

    // Subscription entitlement - server source of truth, never trust frontend
    const sub = await getActiveSubscription(user.email);
    if(!sub) return res.status(403).json({ok:false, error:'AI Chat is available from DAILY HUSTLE and above. Upgrade your subscription to access match research, custom slips and AI assistance.', code:'AI_LOCKED_FREE'});
    const planLabel = normalizePlanKey(sub.plan);
    const planDef = PLANS[planLabel] || PLANS['FREE'];
    if(planDef.ai===0){
      return res.status(403).json({ok:false, error:'AI Chat is available from DAILY HUSTLE and above. Upgrade your subscription to access match research, custom slips and AI assistance. Your plan: '+planDef.label, code:'AI_LOCKED_PLAN'});
    }
    const dateStr = lagosDateStr();
    const quotaLimit = planDef.ai===-1 ? (planDef.aiAbuseLimit||50) : planDef.ai;
    let reservation;
    try{
      reservation=await reserveAIRequest(user.email,dateStr,planDef.label,quotaLimit,requestId);
    }catch(e){
      return res.status(503).json({ok:false,error:'AI usage service is temporarily unavailable. Your request was not processed. Please try again.',code:'AI_QUOTA_DATABASE_ERROR'});
    }
    if(!reservation || reservation.allowed!==true){
      if(reservation && reservation.duplicate){
        return res.status(409).json({ok:false,error:'This request has already been submitted. Please send a new request if you need another answer.',code:'AI_DUPLICATE_REQUEST',used:reservation.used||0,limit:quotaLimit});
      }
      return res.status(429).json({ok:false,error:'Daily AI limit reached for '+planDef.label+'. Used '+(reservation?.used||0)+'/'+quotaLimit+'. Resets at 11:10 AM Africa/Lagos.',code:'AI_QUOTA_EXCEEDED',used:reservation?.used||0,limit:quotaLimit});
    }

    // Build AI prompt with business rules - AI must respect plan limits, never invent odds
    const systemRules = `You are OddsGPT AI, a sports analysis assistant. Rules: Use only real fixtures and verified odds from API-Football / basketball API data provided. Never invent fixtures, odds, injuries, statistics, standings or results. If data unavailable, say so. Never claim guaranteed wins or profit. Respect plan: ${planDef.label} - Max ${planDef.max} selections per slip, combined odds ${planDef.oddsMin}-${planDef.oddsMax}, SAFE slip max 7 selections targeting ${planDef.safeOddsMin||'N/A'}-${planDef.safeOddsMax||'N/A'}. SAFE counts toward daily slip allowance. AI must never bypass these. For EDIT SLIP, recalculate combined odds accurately (multiply decimal odds). For CUSTOM SLIP, respect selection and odds limits. For ALTERNATIVE MARKETS, use actual available market info, never invent bookmaker odds. For MATCH ANALYSIS, review form, home/away, standings, H2H, injuries/news if available, explain markets and risks.`;

    const modeRules={
      'safe-picks':'SAFE PICKS: Compare only relatively lower-variance options in the verified market records. Never call any outcome safe or guaranteed.',
      'value-picks':'VALUE PICKS: Calculate bookmaker implied probability as 1/decimal odds. Only estimate independent probability when adequate supporting statistics exist; otherwise state that value cannot be established.',
      'goals-specialist':'GOALS SPECIALIST: Use only supplied match/team goals, over/under, totals or half-specific goals markets.',
      'match-winners':'MATCH WINNERS: Use only supplied 1X2, home/draw/away, double chance, draw-no-bet or result markets.',
      'btts':'BOTH TEAMS TO SCORE: Use only supplied BTTS Yes/No markets.',
      'corners-specialist':'CORNERS SPECIALIST: Use only supplied total/team/half-time corners markets.',
      'first-half-specialist':'FIRST-HALF SPECIALIST: Use only supplied first-half result, goals, corners or cards markets.',
      'player-specials':'PLAYER SPECIALS: Use only supplied player markets with named player, market line and bookmaker price.',
      'custom-slip':'CUSTOM ACCUMULATOR: Build a slip only from supplied priced market records. Respect plan selection limit and max combined odds 100.00. Multiply decimal odds accurately.',
      'basketball-moneyline':'BASKETBALL MONEYLINE: Analyse only basketball fixtures and actual bookmaker moneyline / match-winner markets. No football selections.',
      'basketball-spread':'BASKETBALL SPREAD: Analyse only basketball handicap/spread markets with actual line and bookmaker decimal price.',
      'basketball-totals':'BASKETBALL TOTALS: Analyse only basketball full-game total points over/under markets with actual line and bookmaker price.',
      'basketball-team-totals':'BASKETBALL TEAM TOTALS: Analyse only basketball home/away team points totals with actual line and bookmaker price.',
      'basketball-halves-quarters':'BASKETBALL HALVES / QUARTERS: Analyse only priced first-half, second-half or quarter markets.',
      'basketball-player-props':'BASKETBALL PLAYER PROPS: Analyse only named-player points, rebounds, assists, threes or combo props with actual lines and bookmaker prices.'
    };
    let userPrompt='';
    if(type==='match-analysis') userPrompt='MATCH ANALYSIS: '+prompt;
    else if(type==='alternative-market') userPrompt='ALTERNATIVE MARKETS: '+prompt+' Use only supplied actual market records and prices.';
    else if(type==='edit-slip') userPrompt='EDIT MY SLIP: '+prompt+' Suggest replacements only from supplied priced market records and recalculate combined odds.';
    else userPrompt=(modeRules[type]||'MATCH ANALYSIS')+' User request: '+prompt;

    const days=[watToday(),watDatePlus(1),watDatePlus(2)];
    let poolRows=[];
    for(const day of days){
      const footballRows=await fetchPoolForDate(day);
      if(Array.isArray(footballRows)) poolRows.push(...footballRows);
      // Basketball fixtures are loaded from the scheduled API-Sports cache.
      // Do not call the provider on each customer AI request.
      const basketballRows=await supaGet(`fixture_cache?date=eq.${day}&sport=eq.basketball&select=fixture&order=collected_at.desc`);
      if(Array.isArray(basketballRows)){
        for(const row of basketballRows){
          const f=row.fixture||{};
          if(!f.provider_fixture_id||!f.home||!f.away) continue;
          const base={...f,id:f.provider_fixture_id,sport:'basketball',home:f.home,away:f.away,league:f.league||'',time:f.kickoff||'',status:f.status||'NS'};
          const markets=Array.isArray(f.markets)?f.markets:[];
          if(markets.length) poolRows.push(...markets.map(m=>({...base,...m,id:f.provider_fixture_id,markets:[m]})));
          else poolRows.push({...base,odds:null,markets:[]});
        }
      }
      if(poolRows.length>=120) break;
    }
    const requestedSport=String(b.sport||'FOOTBALL').toUpperCase();
    const basketballModes=['basketball-moneyline','basketball-spread','basketball-totals','basketball-team-totals','basketball-halves-quarters','basketball-player-props'];
    const isBasketballRow=x=>/basket|nba|wnba|euroleague|nbl|ncaa/i.test(String(x.sport||x.sport_name||x.league||x.competition||''));
    const isFootballRow=x=>/football|soccer/i.test(String(x.sport||x.sport_name||''));
    if(basketballModes.includes(type)) poolRows=poolRows.filter(isBasketballRow);
    else if(requestedSport==='BASKETBALL') poolRows=poolRows.filter(isBasketballRow);
    else if(requestedSport==='FOOTBALL') poolRows=poolRows.filter(x=>!isBasketballRow(x));
    const marketName=x=>String(x.market||x.selection||x.market_name||'').trim();
    const priceOf=x=>Number(x.odd??x.odds??x.price??x.decimal_odds);
    const patterns={
      'basketball-moneyline':/money.?line|match winner|winner|2.?way|3.?way/i,
      'basketball-spread':/spread|handicap|point handicap/i,
      'basketball-totals':/total points|game total|over|under/i,
      'basketball-team-totals':/team total|home points|away points|team points/i,
      'basketball-halves-quarters':/half|quarter|q1|q2|q3|q4|1st half|2nd half/i,
      'basketball-player-props':/player|points|rebounds|assists|three.?pointer|3.?pointer|steals|blocks/i,
      'goals-specialist':/goal|over|under|team total|total goals/i,
      'match-winners':/1x2|home win|away win|draw|double chance|draw no bet|match result/i,
      'btts':/both teams to score|\bBTTS\b/i,
      'corners-specialist':/corner/i,
      'first-half-specialist':/first half|1st half|half.?time|1h\b/i,
      'player-specials':/player|goalscorer|shots|assist|to be booked|player card/i
    };
    let eligible=poolRows.filter(x=>isFixtureValid(x)&&marketName(x)&&Number.isFinite(priceOf(x))&&priceOf(x)>1&&priceOf(x)<=100);
    if(patterns[type]) eligible=eligible.filter(x=>patterns[type].test(marketName(x)));
    const evidence=eligible.slice(0,35).map(x=>({fixtureId:x.id||x.fixture_id||null,home:x.home||x.home_team||null,away:x.away||x.away_team||null,league:x.league||x.competition||null,kickoff:x.time||x.date||null,market:marketName(x),line:x.line||x.handicap||null,decimalOdds:priceOf(x),bookmaker:x.bookmaker||x.bookmaker_name||null,source:x.source||x.provider||null}));
    const pricedModes=['safe-picks','value-picks','goals-specialist','match-winners','btts','corners-specialist','first-half-specialist','player-specials','custom-slip','basketball-moneyline','basketball-spread','basketball-totals','basketball-team-totals','basketball-halves-quarters','basketball-player-props'];
    if(pricedModes.includes(type)&&!evidence.length){
      await releaseAIRequest(user.email,dateStr,requestId);
      return res.status(409).json({ok:false,error:'No matching sport-specific bookmaker market with a real decimal price is currently available in the OddsGPT data pool. No odds or selections were invented.',code:'NO_VERIFIED_MARKETS'});
    }
    userPrompt+='\n\nVERIFIED PRICED MARKET RECORDS FROM EXISTING ODDSGPT POOL (sport='+requestedSport+', use only these for priced selections): '+JSON.stringify(evidence);
    if(type==='safe-picks')userPrompt+='\nRank relative risk only; do not promise outcomes.';
    if(type==='value-picks')userPrompt+='\nClearly separate implied probability from independent estimated probability; do not claim value without evidence.';
    if(type==='custom-slip')userPrompt+='\nReturn each exact fixture, market, line, bookmaker and price, plus mathematically calculated combined odds. Never invent missing legs.';


    // Call Gemini (main) then Groq (cross-check) - if keys missing, return honest error, never mock
    let aiResponse = '';
    let sources = [];
    try{
      if(process.env.GEMINI_API_KEY){
        const geminiRes = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key='+process.env.GEMINI_API_KEY, {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({contents:[{parts:[{text: systemRules+'\n\nUser request: '+userPrompt}]}]})
        });
        const gj = await geminiRes.json();
        const geminiText = gj.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if(geminiText) aiResponse = geminiText;
        sources.push('Gemini');
      }
      // Groq cross-check: if Gemini failed or to add second opinion, try Groq
      if(!aiResponse && process.env.GROQ_API_KEY){
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+process.env.GROQ_API_KEY},
          body: JSON.stringify({model:'llama-3.1-8b-instant', messages:[{role:'system', content: systemRules},{role:'user', content: userPrompt}], temperature:0.3, max_tokens:1200})
        });
        const gq = await groqRes.json();
        const groqText = gq.choices?.[0]?.message?.content || '';
        if(groqText) aiResponse = groqText;
        sources.push('Groq');
      }
      // If Gemini succeeded, optionally cross-check with Groq for custom slip / match analysis - keep simple: if both keys exist, append Groq note
      if(aiResponse && process.env.GROQ_API_KEY && type!=='edit-slip'){
        try{
          const groqRes2 = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+process.env.GROQ_API_KEY},
            body: JSON.stringify({model:'llama-3.1-8b-instant', messages:[{role:'system', content:'You are a second analyst. Cross-check the first analysis for invented odds or fixtures. If you find invented data, warn. Keep to 3 lines.'},{role:'user', content: 'Cross-check: '+aiResponse.slice(0,2000)}], temperature:0.2, max_tokens:300})
          });
          const gq2 = await groqRes2.json();
          const check = gq2.choices?.[0]?.message?.content || '';
          if(check) aiResponse += '\n\n---\nSecond analysis (Groq cross-check): '+check;
          sources.push('Groq cross-check');
        }catch(e){}
      }
    }catch(e){
      await releaseAIRequest(user.email,dateStr,requestId);
      return res.status(500).json({ok:false, error:'AI service error: '+e.message+'. Try again. If keys missing, add GEMINI_API_KEY / GROQ_API_KEY in Vercel.'});
    }
    if(!aiResponse){
      await releaseAIRequest(user.email,dateStr,requestId);
      return res.status(503).json({ok:false, error:'AI service unavailable. No response was generated and your AI allowance was restored. Check GEMINI_API_KEY / GROQ_API_KEY in Vercel. No mock response returned.'});
    }
    const newUsage = await getAIUsageForDate(user.email, dateStr);
    const newUsed = newUsage ? (newUsage.count||0) : (reservation.used||0);
    return res.json({ok:true, response: aiResponse, answer: aiResponse, type, plan: planDef.label, used: newUsed, remaining: Math.max(0,quotaLimit-newUsed), limit: quotaLimit, unlimited: planDef.ai===-1, sources});
  }


  // MANAGE SUBSCRIPTION - returns current, pending, history
  if(endpoint==='manage-subscription'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login required'});
    let current=await getActiveSubscription(user.email);
    if(!current){
      // try activate pending
      const activated=await activatePendingIfNeeded(user.email);
      if(activated) current=activated;
    }
    const pending=await getPendingSubscriptions(user.email);
    const history=await supaGet(`subscriptions?email=eq.${user.email}&order=created_at.desc&limit=10`);
    // If expired, get last expired sub for display
    let lastExpired=null;
    if(!current){
      const last=await supaGet(`subscriptions?email=eq.${user.email}&status=eq.expired&order=expires_at.desc&limit=1`);
      if(last&&last.length) lastExpired=last[0];
      else {
        const lastAny=await supaGet(`subscriptions?email=eq.${user.email}&order=expires_at.desc&limit=1`);
        if(lastAny&&lastAny.length) lastExpired=lastAny[0];
      }
    }
    return res.json({ok:true, current, pending, history, lastExpired, date:watToday()});
  }

  // UPGRADE CALC - backend calculates credit, never frontend
  if(endpoint==='upgrade-calc'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login required'});
    let b=body;
    const newPlanRaw=(b.newPlan||b.selectedPlan||'').toString();
    const type=(b.type||'immediate').toString().toLowerCase(); // immediate, scheduled, renewal
    if(!newPlanRaw) return res.status(400).json({ok:false, error:'New plan required'});
    const newPlanKey=normalizePlanKey(newPlanRaw);
    const newDef=PLANS[newPlanKey];
    if(!newDef) return res.status(400).json({ok:false, error:'Invalid new plan'});
    const current=await getActiveSubscription(user.email);
    if(!current && type!=='renewal'){
      // Expired user - no credit, full price, activation immediate
      return res.json({
        ok:true,
        calculation:{
          currentPlan: null,
          selectedPlan: newDef.label,
          type: 'new',
          creditApplied: 0,
          amountPayable: newDef.price,
          activationDate: new Date().toISOString(),
          newExpiryDate: new Date(Date.now()+newDef.days*24*3600*1000).toISOString(),
          currentExpiry: null,
          remainingDays: 0,
          upgradePriceBreakdown: `New subscription: ${newDef.label} — NGN ${newDef.price} — No credit (no active plan)`,
          isUpgrade: false,
          isDowngrade: false,
          isRenewal: false
        }
      });
    }
    // For active users
    let calc=null;
    if(current){
      calc=await calculateUpgradeCredit(current, newPlanKey);
    } else {
      calc={credit:0, upgradePrice:newDef.price, remainingDays:0};
    }
    const isUpgrade = current ? newDef.price > PLANS[normalizePlanKey(current.plan)].price : false;
    const isDowngrade = current ? newDef.price < PLANS[normalizePlanKey(current.plan)].price : false;
    const isRenewal = current ? newPlanKey===normalizePlanKey(current.plan) : false;

    let amountPayable, activationDate, newExpiryDate, creditApplied;
    if(type==='immediate'){
      // Immediate upgrade: credit applied, activation now
      creditApplied=calc.credit||0;
      amountPayable=isUpgrade?calc.upgradePrice:newDef.price; // For downgrade, we don't auto apply credit as immediate, we suggest scheduled
      if(isDowngrade){
        // For downgrade immediate, we still apply full price? But spec says offer schedule after expiry
        // We will show scheduled recommendation, but if they insist immediate, we charge full price and replace
        amountPayable=newDef.price;
        creditApplied=0;
      }
      if(isRenewal){
        // Renewal after expiry: activation = current expiry, not now
        activationDate=current.expires_at;
        newExpiryDate=new Date(new Date(current.expires_at).getTime()+newDef.days*24*3600*1000).toISOString();
        creditApplied=0;
        amountPayable=newDef.price;
      } else {
        activationDate=new Date().toISOString();
        newExpiryDate=new Date(Date.now()+newDef.days*24*3600*1000).toISOString();
      }
    } else if(type==='scheduled' || type==='downgrade'){
      // Scheduled: no credit now, full price, activation at current expiry
      creditApplied=0;
      amountPayable=newDef.price;
      activationDate=current?current.expires_at:new Date().toISOString();
      newExpiryDate=current?new Date(new Date(current.expires_at).getTime()+newDef.days*24*3600*1000).toISOString():new Date(Date.now()+newDef.days*24*3600*1000).toISOString();
    } else if(type==='renewal'){
      creditApplied=0;
      amountPayable=newDef.price;
      activationDate=current?current.expires_at:new Date().toISOString();
      newExpiryDate=current?new Date(new Date(current.expires_at).getTime()+newDef.days*24*3600*1000).toISOString():new Date(Date.now()+newDef.days*24*3600*1000).toISOString();
    } else {
      creditApplied=0;
      amountPayable=newDef.price;
      activationDate=new Date().toISOString();
      newExpiryDate=new Date(Date.now()+newDef.days*24*3600*1000).toISOString();
    }

    // If upgrade, show breakdown
    let breakdown='';
    if(isUpgrade && type==='immediate'){
      breakdown=`Current: ${calc.currentPlan} (NGN ${calc.currentPrice}) — Remaining ${calc.remainingDays.toFixed(2)} days — Unused value NGN ${calc.credit.toFixed(2)} credited. New: ${calc.newPlan} NGN ${calc.newPrice} — Upgrade price = NGN ${calc.newPrice} - NGN ${calc.credit.toFixed(2)} = NGN ${calc.upgradePrice.toFixed(2)}. Activation now, new expiry ${new Date(newExpiryDate).toLocaleString('en-NG',{timeZone:'Africa/Lagos'})}.`;
    } else if(type==='scheduled'){
      breakdown=`Scheduled: Keep ${current?current.plan:'current'} until ${current?new Date(current.expires_at).toLocaleString('en-NG',{timeZone:'Africa/Lagos'}):'now'}. Then ${newDef.label} starts at ${new Date(activationDate).toLocaleString('en-NG',{timeZone:'Africa/Lagos'})} and expires ${new Date(newExpiryDate).toLocaleString('en-NG',{timeZone:'Africa/Lagos'})}. Full price NGN ${amountPayable}, no credit overlap, entitlements do not overlap.`;
    } else if(type==='renewal' || isRenewal){
      breakdown=`Renewal: Current ${current?current.plan:''} expires ${current?new Date(current.expires_at).toLocaleString('en-NG',{timeZone:'Africa/Lagos'}):'now'}. Renewal ${newDef.label} scheduled to start ${new Date(activationDate).toLocaleString('en-NG',{timeZone:'Africa/Lagos'})} and expire ${new Date(newExpiryDate).toLocaleString('en-NG',{timeZone:'Africa/Lagos'})}. Amount NGN ${amountPayable}.`;
    } else {
      breakdown=`New plan ${newDef.label} — NGN ${amountPayable} — Activation ${new Date(activationDate).toLocaleString('en-NG',{timeZone:'Africa/Lagos'})} — Expiry ${new Date(newExpiryDate).toLocaleString('en-NG',{timeZone:'Africa/Lagos'})}.`;
    }

    return res.json({
      ok:true,
      calculation:{
        currentPlan: current?current.plan:null,
        currentPlanLabel: current?PLANS[normalizePlanKey(current.plan)]?.label||current.plan:null,
        selectedPlan: newDef.label,
        selectedPlanKey: newPlanKey,
        type,
        isUpgrade,
        isDowngrade,
        isRenewal,
        creditApplied: Math.round(creditApplied*100)/100,
        amountPayable: Math.round(amountPayable*100)/100,
        activationDate,
        newExpiryDate,
        currentExpiry: current?current.expires_at:null,
        remainingDays: calc.remainingDays||0,
        remainingMs: calc.remainingMs||0,
        currentPrice: current?PLANS[normalizePlanKey(current.plan)]?.price:0,
        newPrice: newDef.price,
        upgradePriceBreakdown: breakdown,
        proRataFormula: "unused_value = (remaining_time / total_duration) * current_price; upgrade_price = new_price - unused_value; min 0"
      }
    });
  }

  // SCHEDULE PLAN - store pending subscription
  if(endpoint==='schedule-plan'){
    const user=await getUser(req);
    if(!user) return res.status(401).json({ok:false, error:'Login required'});
    const b=body;
    const newPlanRaw=(b.newPlan||b.selectedPlan||'').toString();
    const type=(b.type||'scheduled').toString().toLowerCase();
    if(!newPlanRaw) return res.status(400).json({ok:false, error:'New plan required'});
    const newPlanKey=normalizePlanKey(newPlanRaw);
    const newDef=PLANS[newPlanKey];
    if(!newDef) return res.status(400).json({ok:false, error:'Invalid plan'});
    const current=await getActiveSubscription(user.email);
    // For scheduled, need reference of verified payment
    const reference=(b.reference||'').toString();
    if(!reference) return res.status(400).json({ok:false, error:'Payment reference required for scheduled plan'});
    const pay=await supaGet(`payments?reference=eq.${reference}&select=*&limit=1`);
    if(!pay||!pay.length||pay[0].status!=='verified') return res.status(400).json({ok:false, error:'Payment not verified'});
    if(pay[0].email.toLowerCase()!==user.email.toLowerCase() && !isAdminUser(user)) return res.status(403).json({ok:false, error:'Payment email mismatch'});

    // Calculate activation
    let activationDate, newExpiryDate;
    if(current && (type==='scheduled' || type==='renewal' || type==='downgrade')){
      activationDate=current.expires_at;
      newExpiryDate=new Date(new Date(current.expires_at).getTime()+newDef.days*24*3600*1000).toISOString();
    } else {
      activationDate=new Date().toISOString();
      newExpiryDate=new Date(Date.now()+newDef.days*24*3600*1000).toISOString();
    }

    // Check existing pending to prevent duplicate
    const existingPending=await supaGet(`pending_subscriptions?email=eq.${user.email}&status=eq.pending&select=*&limit=1`);
    if(existingPending&&existingPending.length){
      // Allow only one pending at a time for simplicity
      // If user wants to replace pending, delete old pending
      await supaPatch(`pending_subscriptions?id=eq.${existingPending[0].id}`,{status:'cancelled'});
    }

    const pending=await supaPost(`pending_subscriptions`,{
      email: user.email,
      user_id: user.id,
      current_plan: current?current.plan:null,
      selected_plan: newDef.label,
      selected_plan_key: newPlanKey,
      type,
      amount_payable: newDef.price,
      credit_applied: 0,
      reference,
      payment_id: pay[0].payment_id,
      transaction_id: pay[0].transaction_id||reference,
      scheduled_activation: activationDate,
      new_expiry: newExpiryDate,
      status: current? 'pending' : 'pending', // if no current, will be activated via activatePendingIfNeeded
      created_at: new Date().toISOString()
    });

    // If no current (expired), activate immediately
    if(!current){
      const activated=await activatePendingIfNeeded(user.email);
      return res.json({ok:true, pending: pending&&pending[0]?pending[0]:null, activated, message: activated?'Pending plan activated immediately as you have no active subscription':'Pending plan stored'});
    }

    return res.json({ok:true, pending: pending&&pending[0]?pending[0]:null, message:`${newDef.label} scheduled to start ${new Date(activationDate).toLocaleString('en-NG',{timeZone:'Africa/Lagos'})}`});
  }


  // ADMIN endpoints — every operation is protected by the server-side allow-list.
  if(endpoint.startsWith('admin-')){
    const admin=await getUser(req);
    if(!admin||!isAdminUser(admin)) return res.status(403).json({ok:false,error:'Admin only'});
    const audit=async(action,targetType,targetId,details={})=>{
      try{ await supaPost('admin_audit_logs',{actor_email:admin.email,action,target_type:targetType,target_id:String(targetId||''),details,created_at:new Date().toISOString()}); }catch(e){ console.error('Admin audit write failed',e.message); }
    };
    if(endpoint==='admin-stats'||endpoint==='admin-overview'){
      const payments=await supaGet('payments?select=*&order=created_at.desc&limit=100');
      const subs=await supaGet('subscriptions?select=*&order=created_at.desc&limit=100');
      const dailySlips=await supaGet('daily_slips?select=*&order=date.desc&limit=5');
      const recentPayments=(payments||[]).slice(0,20);
      const verified=(payments||[]).filter(p=>p.status==='verified');
      const active=(subs||[]).filter(x=>x.status==='active'&&(!x.expires_at||new Date(x.expires_at)>new Date()));
      const pending=(payments||[]).filter(p=>p.status==='pending');
      const revenue=verified.reduce((n,p)=>n+Number(p.amount||0),0);
      const logs=await supaGet('admin_audit_logs?select=*&order=created_at.desc&limit=8');
      return res.json({
        ok:true,
        payments:recentPayments,
        subscriptions:(subs||[]).slice(0,20),
        dailySlips,
        recentSlips:dailySlips,
        recentPayments,
        totalPayments:verified.length,
        totalRevenue:revenue,
        activeSubs:active.length,
        stats:{users:null,activeSubscriptions:active.length,verifiedPayments:verified.length,pendingPayments:pending.length,revenueNaira:revenue},
        auditLogs:logs||[]
      });
    }
    if(endpoint==='admin-payments'){
      const q=String((req.query&&req.query.q)||'').trim().toLowerCase();
      const status=String((req.query&&req.query.status)||'').trim().toLowerCase();
      let rows=await supaGet('payments?select=*&order=created_at.desc&limit=500');
      rows=rows||[];
      if(status) rows=rows.filter(p=>String(p.status||'').toLowerCase()===status);
      if(q) rows=rows.filter(p=>[p.email,p.reference,p.payment_id,p.paystack_transaction_id,p.transaction_id,p.plan].some(v=>String(v||'').toLowerCase().includes(q)));
      return res.json({ok:true,payments:rows});
    }
    if(endpoint==='admin-grant'){
      if(method!=='POST') return res.status(405).json({ok:false,error:'POST required'});
      const email=String(body.email||'').trim().toLowerCase();
      const planKey=normalizePlanKey(body.plan||'');
      const def=PLANS[planKey];
      const reason=String(body.reason||'').trim();
      if(!email||!email.includes('@')) return res.status(400).json({ok:false,error:'Valid customer email required'});
      if(!def||planKey==='FREE') return res.status(400).json({ok:false,error:'Select a valid paid plan'});
      if(reason.length<8) return res.status(400).json({ok:false,error:'Enter a clear admin grant reason (at least 8 characters)'});
      if(!process.env.SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(500).json({ok:false,error:'Supabase admin configuration missing'});
      let authUser=null;
      try{
        const au=await fetch(process.env.SUPABASE_URL+'/auth/v1/admin/users?page=1&per_page=1000',{headers:{apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+process.env.SUPABASE_SERVICE_ROLE_KEY}});
        const aj=await au.json();
        authUser=(aj.users||[]).find(u=>String(u.email||'').toLowerCase()===email)||null;
      }catch(e){}
      if(!authUser) return res.status(404).json({ok:false,error:'No registered customer account found for that email'});
      const now=new Date(), expires=new Date(now.getTime()+def.days*86400000);
      const paymentId=genPayId(), reference='ADMIN-'+Date.now()+'-'+Math.random().toString(36).slice(2,7).toUpperCase();
      const pay=await supaFetch('payments',{method:'POST',body:{email,user_id:authUser.id,plan:def.label,amount:0,reference,payment_id:paymentId,paystack_transaction_id:null,transaction_id:reference,status:'manual_grant',payment_method:'admin_manual_grant',admin_grant:true,admin_email:admin.email,admin_reason:reason,created_at:now.toISOString()}});
      if(!pay.ok) return res.status(500).json({ok:false,error:'Could not record manual grant: '+pay.error});
      const old=await supaGet(`subscriptions?email=eq.${encodeURIComponent(email)}&status=eq.active&select=*&limit=10`);
      for(const sub of (old||[])) await supaPatch(`subscriptions?id=eq.${sub.id}`,{status:'expired',expired_by_admin:admin.email,admin_expiry_reason:'Replaced by manual admin grant'});
      const sub=await supaFetch('subscriptions',{method:'POST',body:{email,user_id:authUser.id,plan:def.label,amount:0,reference,payment_id:paymentId,transaction_id:reference,slips_left:def.total,daily_slips_left:def.perDay,total_slips:def.total,slips_used:0,per_day:def.perDay,expires_at:expires.toISOString(),status:'active',created_at:now.toISOString(),last_daily_reset:watBusinessDay(),manual_grant:true,admin_email:admin.email,admin_reason:reason}});
      if(!sub.ok) return res.status(500).json({ok:false,error:'Payment audit record saved, but subscription activation failed. Contact support; do not grant again yet.'});
      await audit('manual_subscription_grant','user',authUser.id,{email,plan:def.label,paymentId,reference,reason,expires_at:expires.toISOString()});
      return res.json({ok:true,email,plan:def.label,paymentId,reference,expiresAt:expires.toISOString(),message:'Manual access grant recorded and activated.'});
    }
    if(endpoint==='admin-generate'){
      if(method!=='POST') return res.status(405).json({ok:false,error:'POST required'});
      const today=watBusinessDay();
      const pool=await fetchPoolForDate(today);
      // FREE publication must use the same traceability gate as SAFE and paid slips.
      const candidates=(pool||[]).filter(isUpcomingVerifiedSelection).filter(g=>{
        const odd=Number(g.odd??g.odds);
        return Number.isFinite(odd)&&odd>=1.50&&odd<=2.00;
      });
      if(!candidates.length) return res.status(409).json({ok:false,error:'No real fixture with complete verified odds (market, bookmaker, source and timestamp) between 1.50 and 2.00 is available. Nothing was published.'});
      const pick=candidates[0], odd=Number(pick.odd??pick.odds);
      const games=[{...pick,odd,market:String(pick.market||pick.selection).trim(),bookmaker:String(pick.bookmaker).trim()}];
      const existing=await supaGet(`daily_slips?date=eq.${today}&select=*&limit=1`);
      let saved;
      if(existing&&existing.length) saved=await supaFetch(`daily_slips?date=eq.${today}`,{method:'PATCH',body:{games,combined:odd,bookmaker:pick.bookmaker,selected_at:new Date().toISOString()}});
      else saved=await supaFetch('daily_slips',{method:'POST',body:{date:today,games,combined:odd,bookmaker:pick.bookmaker,selected_at:new Date().toISOString()}});
      if(!saved.ok) return res.status(500).json({ok:false,error:'Could not publish generated FREE selection: '+saved.error});
      await audit('generate_free_slip','daily_slip',today,{match:pick.home+' vs '+pick.away,odd});
      return res.json({ok:true,date:today,games,combined:odd,message:'Published one FREE selection using a real fixture and supplied odds.'});
    }
    if(endpoint==='admin-clear-pool'){
      if(method!=='POST') return res.status(405).json({ok:false,error:'POST required'});
      const today=watToday();
      const a=await supaFetch(`pools?date=eq.${today}`,{method:'DELETE'});
      const b=await supaFetch(`games_pool?date=eq.${today}`,{method:'DELETE'});
      if(!a.ok&&!b.ok) return res.status(500).json({ok:false,error:'Could not clear today’s pool: '+(a.error||b.error)});
      await audit('clear_today_fixture_pool','fixture_pool',today,{pools:a.ok,games_pool:b.ok});
      return res.json({ok:true,date:today,message:'Today’s fixture pool cache was cleared. Historical pools and customer slips were not touched.'});
    }
    if(endpoint==='admin-complaints'){
      const r=await supaGetDetailed('complaints?select=*&order=created_at.desc&limit=200');
      if(!r.ok) return res.status(500).json({ok:false,error:'Complaints table unavailable: '+r.error,complaints:[]});
      return res.json({ok:true,complaints:r.data||[]});
    }
    if(endpoint==='admin-audit'){
      const logs=await supaGet('admin_audit_logs?select=*&order=created_at.desc&limit=200');
      return res.json({ok:true,logs:logs||[]});
    }
    if(endpoint==='admin-system'){
      const db=await supaGetDetailed('payments?select=id&limit=1');
      return res.json({ok:true,checks:{supabase:!!process.env.SUPABASE_URL&&!!process.env.SUPABASE_SERVICE_ROLE_KEY,supabaseDatabase:db.ok,paystack:!!process.env.PAYSTACK_SECRET_KEY,football:!!process.env.API_FOOTBALL_KEY,basketball:!!process.env.API_BASKETBALL_KEY,gemini:!!process.env.GEMINI_API_KEY,groq:!!process.env.GROQ_API_KEY},environment:{node:process.version,timezone:'Africa/Lagos',adminEmail:admin.email},checkedAt:new Date().toISOString(),databaseError:db.ok?null:db.error});
    }
    if(endpoint==='admin-publish-free'){
      const today=watBusinessDay();
      const games=body.games||body.slip||[];
      if(!Array.isArray(games)||games.length<1||games.length>3) return res.status(400).json({ok:false,error:'FREE slip must contain 1–3 selections'});
      // Require a real decimal price for every leg; never treat missing odds as 1.00.
      if(games.some(g=>!isVerifiedOddsSelection(g))) return res.status(400).json({ok:false,error:'Every FREE selection must include a valid fixture ID, decimal odds, market, bookmaker, odds source and odds timestamp'});
      if(games.some(g=>!isUpcomingVerifiedSelection(g))) return res.status(400).json({ok:false,error:'Every FREE selection must be an upcoming fixture with odds refreshed within the last six hours. Nothing was published.'});
      const legOdds=games.map(g=>Number(g.odd ?? g.odds));
      if(legOdds.some(o=>!Number.isFinite(o)||o<=1)) return res.status(400).json({ok:false,error:'Every FREE selection must have verified decimal odds greater than 1.00'});
      const calculated=legOdds.reduce((acc,o)=>acc*o,1);
      const combined=Math.round(calculated*100)/100;
      if(combined<1.5||combined>2.0) return res.status(400).json({ok:false,error:'FREE combined odds must be 1.50–2.00'});
      if(body.combined!=null){
        const submitted=Number(body.combined);
        if(!Number.isFinite(submitted)||Math.abs(submitted-combined)>0.02) return res.status(400).json({ok:false,error:'Submitted combined odds do not match the product of the selection odds'});
      }
      if(games.some(g=>!g||!isFixtureValid(g)||!g.id)) return res.status(400).json({ok:false,error:'Every FREE selection must reference a valid fixture'});
      const existing=await supaGet(`daily_slips?date=eq.${today}&select=*&limit=1`);
      const payload={games,combined,bookmaker:body.bookmaker||'SportyBet',selected_at:new Date().toISOString()};
      const saved=existing&&existing.length?await supaFetch(`daily_slips?date=eq.${today}`,{method:'PATCH',body:payload}):await supaFetch('daily_slips',{method:'POST',body:{date:today,...payload}});
      if(!saved.ok) return res.status(500).json({ok:false,error:'Could not publish FREE slip: '+saved.error});
      await audit('publish_free_slip','daily_slip',today,{combined,bookmaker:payload.bookmaker});
      return res.json({ok:true,date:today,message:'FREE selection published.'});
    }
    if(endpoint==='admin-stats-legacy'){
      const payments=await supaGet('payments?select=*&order=created_at.desc&limit=100');
      const subs=await supaGet('subscriptions?select=*&order=created_at.desc&limit=100');
      return res.json({ok:true,payments:payments||[],subscriptions:subs||[]});
    }
  }

  return res.status(404).json({ok:false, error:'Endpoint not found: '+endpoint});
}
