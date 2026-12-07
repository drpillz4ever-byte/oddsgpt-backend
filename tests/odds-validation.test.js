import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source=readFileSync(new URL('../api/index.js',import.meta.url),'utf8');
const match=source.match(/function isVerifiedOddsSelection\(g\)\s*\{[\s\S]*?\n\}/);
assert.ok(match,'isVerifiedOddsSelection must remain defined in api/index.js');
const isVerifiedOddsSelection=new Function(`${match[0]}; return isVerifiedOddsSelection;`)();

const valid={
  id:'fixture-123',
  odd:1.65,
  market:'Over 1.5 Goals',
  bookmaker:'ExampleBook',
  odds_source:'verified-odds-feed',
  odds_updated_at:'2026-11-29T10:00:00.000Z'
};

test('accepts a complete traceable odds selection',()=>{
  assert.equal(isVerifiedOddsSelection(valid),true);
});

for (const [label,patch] of [
  ['fixture ID',{id:''}],
  ['decimal odds',{odd:null}],
  ['market',{market:''}],
  ['bookmaker',{bookmaker:''}],
  ['odds source',{odds_source:''}],
  ['odds timestamp',{odds_updated_at:'not-a-date'}],
  ['odds above 1.00',{odd:1}]
]) {
  test(`rejects selection missing or invalid ${label}`,()=>{
    assert.equal(isVerifiedOddsSelection({...valid,...patch}),false);
  });
}


test('uses a currently supported Gemini Flash model in every AI path',()=>{
  assert.equal(source.includes('gemini-1.5-flash'),false,'retired Gemini 1.5 Flash must not be called');
  const modelCalls=source.match(/models\/gemini-3\.8-flash:generateContent/g)||[];
  assert.ok(modelCalls.length>=2,'both Gemini request paths must use Gemini 3.8 Flash');
});

test('FREE auto-publication rejects selections without complete odds provenance',()=>{
  const start=source.indexOf("if(endpoint==='admin-generate')");
  const end=source.indexOf("if(endpoint==='admin-clear-pool')",start);
  assert.ok(start>=0&&end>start,'admin-generate route must exist');
  const route=source.slice(start,end);
  assert.ok(route.includes('.filter(isUpcomingVerifiedSelection)'), 'FREE auto-publication must apply the upcoming-fixture and odds provenance validator');
  assert.match(route,/bookmaker:pick\.bookmaker/,'FREE publication must retain the real bookmaker');
  assert.doesNotMatch(route,/Market supplied by odds feed|Odds feed/,'FREE publication must not invent market or bookmaker metadata');
});


test('daily FREE-slip migration creates the shared publication table without touching customer data',()=>{
  const migration=readFileSync(new URL('../migrations/2026-12-01-daily-slips.sql',import.meta.url),'utf8');
  assert.match(migration,/CREATE TABLE IF NOT EXISTS public\.daily_slips/);
  assert.match(migration,/date DATE NOT NULL UNIQUE/);
  assert.match(migration,/games JSONB NOT NULL/);
  assert.match(migration,/ENABLE ROW LEVEL SECURITY/);
  assert.doesNotMatch(migration,/DROP TABLE|TRUNCATE|DELETE FROM|DROP COLUMN/i);
});

test('scheduled FREE publication is protected by CRON_SECRET and requires complete verified odds',()=>{
  const start=source.indexOf("if(endpoint==='publish-free-slip')");
  const end=source.indexOf("if(endpoint==='free-slip')",start);
  assert.ok(start>=0&&end>start,'scheduled FREE publication route must exist');
  const route=source.slice(start,end);
  assert.match(route,/CRON_SECRET/);
  assert.ok(route.includes('.filter(isUpcomingVerifiedSelection)'), 'scheduled publisher must apply upcoming-fixture and odds provenance validation');
  assert.match(route,/alreadyPublished/);
  assert.match(route,/Nothing was published/);
});

test('Vercel schedules FREE publication after fixture collection',()=>{
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
  assert.ok(config.crons.some(c=>c.path.includes('collect-fixtures')&&c.schedule==='0 8 * * *'));
  assert.ok(config.crons.some(c=>c.path.includes('publish-free-slip')&&c.schedule==='10 10 * * *'));
});


test('FREE slip eligibility requires a future kickoff and odds refreshed within six hours',()=>{
  const helperMatch=source.match(/function isUpcomingVerifiedSelection\(g, now=Date\.now\(\)\)\s*\{[\s\S]*?\n\}/);
  assert.ok(helperMatch,'isUpcomingVerifiedSelection must be defined');
  const isUpcoming=new Function('isFixtureValid','isVerifiedOddsSelection',`${helperMatch[0]}; return isUpcomingVerifiedSelection;`)(()=>true,()=>true);
  const now=Date.parse('2026-12-01T14:00:00.000Z');
  const base={time:'2026-12-01T17:00:00.000Z',status:'NS',odds_updated_at:'2026-12-01T13:30:00.000Z'};
  assert.equal(isUpcoming(base,now),true);
  assert.equal(isUpcoming({...base,time:'2026-12-01T13:00:00.000Z'},now),false);
  assert.equal(isUpcoming({...base,odds_updated_at:'2026-12-01T07:00:00.000Z'},now),false);
  assert.equal(isUpcoming({...base,status:'1H'},now),false);
});


test('stale or started legacy pools do not block fallback to the current fixture cache',()=>{
  const start=source.indexOf('async function fetchPoolForDate');
  const end=source.indexOf('function isVerifiedOddsSelection',start);
  assert.ok(start>=0&&end>start,'fetchPoolForDate must exist');
  const poolLoader=source.slice(start,end);
  assert.match(poolLoader,/cand\.some\(isUpcomingVerifiedSelection\)/,'primary pools must contain a currently eligible selection before short-circuiting');
  assert.match(poolLoader,/games_pool[\s\S]*?cand\.some\(isUpcomingVerifiedSelection\)/,'legacy games_pool must not block cache fallback with stale or started fixtures');
  assert.match(poolLoader,/fixture_cache/,'fixture cache must remain the next fallback source');
});


test('FREE slip cache loader checks the next calendar date for pre-match odds',()=>{
  const start=source.indexOf('async function fetchPoolForDate');
  const end=source.indexOf('function isVerifiedOddsSelection',start);
  const loader=source.slice(start,end);
  assert.match(loader,/const nextDate=new Date\(Date\.UTC\(year,month-1,day\+1\)\)/);
  assert.match(loader,/for\(const cacheDate of \[dateStr,nextDate\]\)/);
  assert.match(loader,/fixture_cache\?date=eq\.\$\{cacheDate\}/);
});
