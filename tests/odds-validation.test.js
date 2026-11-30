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
  assert.match(route,/filter\(isVerifiedOddsSelection\)/,'FREE auto-publication must apply the odds provenance validator');
  assert.match(route,/bookmaker:pick\.bookmaker/,'FREE publication must retain the real bookmaker');
  assert.doesNotMatch(route,/Market supplied by odds feed|Odds feed/,'FREE publication must not invent market or bookmaker metadata');
});
