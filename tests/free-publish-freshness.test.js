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

test('Paystack checkout does not initialize payment unless the account-owned pending payment row is saved',()=>{
  const start=source.indexOf("if(endpoint==='paystack-init')");
  const end=source.indexOf("if(endpoint==='paystack-verify')",start);
  assert.ok(start>=0&&end>start,'Paystack initialization route must exist');
  const route=source.slice(start,end);
  assert.ok(route.includes("const pendingPayment=await supaFetch('payments'"), 'checkout must inspect the database insert result');
  assert.ok(route.includes('if(!pendingPayment.ok||!Array.isArray(pendingPayment.data)||!pendingPayment.data.length)'), 'checkout must fail closed on an unsuccessful or empty insert');
  assert.ok(route.indexOf('pendingPayment.ok')<route.indexOf("https://api.paystack.co/transaction/initialize"), 'database persistence must happen before Paystack is called');
});

test('manual FREE publication still enforces 1.50–2.00 combined odds and maximum three selections',()=>{
  const start=source.indexOf("if(endpoint==='admin-publish-free')");
  const end=source.indexOf("if(endpoint==='admin-stats-legacy')",start);
  const route=source.slice(start,end);
  assert.match(route,/games\.length<1\|\|games\.length>3/);
  assert.match(route,/combined<1\.5\|\|combined>2\.0/);
});
