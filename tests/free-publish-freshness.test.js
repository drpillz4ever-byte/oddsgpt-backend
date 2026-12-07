import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source=readFileSync(new URL('../api/index.js',import.meta.url),'utf8');

test('manual FREE publication rejects started fixtures and stale odds',()=>{
  const start=source.indexOf("if(endpoint==='admin-publish-free')");
  const end=source.indexOf("if(endpoint==='admin-stats-legacy')",start);
  assert.ok(start>=0&&end>start,'manual FREE publication route must exist');
  const route=source.slice(start,end);
  assert.ok(route.includes('games.some(g=>!isUpcomingVerifiedSelection(g))'), 'manual publishing must enforce future kickoff and six-hour odds freshness');
  assert.ok(route.includes('Nothing was published.'), 'invalid manual selection must fail closed');
});

test('manual FREE publication still enforces 1.50–2.00 combined odds and maximum three selections',()=>{
  const start=source.indexOf("if(endpoint==='admin-publish-free')");
  const end=source.indexOf("if(endpoint==='admin-stats-legacy')",start);
  const route=source.slice(start,end);
  assert.match(route,/games\.length<1\|\|games\.length>3/);
  assert.match(route,/combined<1\.5\|\|combined>2\.0/);
});
