#!/usr/bin/env node
/**
 * End-to-end smoke test against the RUNNING local stack (API :4000, web :3300).
 * Uses the seeded dev accounts (password: creefi-dev-password). Fictional data only.
 * Exits non-zero on the first failed check. Usage: node scripts/dev/smoke.mjs
 */
import crypto from 'node:crypto';

const API = process.env.API_URL ?? 'http://localhost:4000/api';
const WEB = process.env.WEB_URL ?? 'http://localhost:3300';
const PASSWORD = 'creefi-dev-password';
let passed = 0;

function check(cond, label, detail) {
  if (!cond) {
    console.error(`FAIL  ${label}${detail ? `\n      ${JSON.stringify(detail)}` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok    ${label}`);
}

async function call(method, path, { token, body, headers = {} } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, body: json };
}

const login = async (email) => {
  const r = await call('POST', '/auth/login', { body: { email, password: PASSWORD } });
  check(r.status === 200, `login ${email}`, r.body);
  return r.body.token;
};

const key = () => crypto.randomUUID();

// --- platform
const health = await call('GET', '/health');
check(health.status === 200, 'API health');
const flags = await call('GET', '/features');
check(flags.body?.protectedCredits === true, 'protected credits enabled', flags.body);

// --- web pages render (public + login)
for (const path of ['/', '/directory', '/pricing', '/how-it-works', '/login', '/signup']) {
  const r = await fetch(`${WEB}${path}`);
  check(r.status === 200, `web ${path} → 200`, r.status);
}

// --- actors
const brand = await login('brand@creefi.local');
const admin = await login('admin@creefi.local');
const creators = await call('GET', '/creators?limit=10');
check(creators.status === 200 && creators.body.creators.length >= 3, 'public directory lists creators');
check(
  creators.body.creators.every((c) => !('phone' in c) && !('email' in c)),
  'directory carries no contact fields',
);
const [c1, c2, c3] = creators.body.creators;

const creatorTokens = {};
for (let i = 1; i <= 4; i += 1) {
  const t = await login(`creator${i}@creefi.local`);
  const me = await call('GET', '/profile', { token: t });
  creatorTokens[me.body.profile.id] = t;
}

const balance = async () => (await call('GET', '/credits/balance', { token: brand })).body;
const start = await balance();
check(typeof start.balance === 'number' && start.reserved === 0, 'brand wallet readable', start);

// --- withdraw any leftover pending requests from earlier smoke runs
const pending = await call('GET', '/proposals?status=sent&limit=50', { token: brand });
for (const p of pending.body.proposals) {
  await call('POST', `/proposals/${p.id}/withdraw`, { token: brand });
}
const base = await balance();

const BRIEF = `Smoke ${new Date().toISOString()}: one reel + three stories for our Park Street launch.`;

// --- T13 reserve → counteroffer keeps it locked → brand accepts → consumed
const k1 = key();
const sent = await call('POST', '/proposals', {
  token: brand,
  headers: { 'Idempotency-Key': k1 },
  body: { creatorId: c1.id, briefText: BRIEF },
});
check(sent.status === 201 || (sent.status === 200 && sent.body.chargePath === 'free'), 'send request', sent.body);
const reservedPath = sent.body.chargePath === 'reserve';

// T15 replay
const replay = await call('POST', '/proposals', {
  token: brand,
  headers: { 'Idempotency-Key': k1 },
  body: { creatorId: c1.id, briefText: BRIEF },
});
check(replay.status === 200 && replay.body.proposalId === sent.body.proposalId, 'idempotent replay returns original');
const afterSend = await balance();
if (reservedPath) {
  check(
    afterSend.balance === base.balance - 1 && afterSend.reserved === base.reserved + 1,
    'one credit moved available → reserved (once)',
    { base, afterSend },
  );
}

const counter = await call('POST', `/proposals/${sent.body.proposalId}/counteroffer`, {
  token: creatorTokens[c1.id],
  body: {
    compensationType: 'cash',
    cashPaise: 1200000,
    deliverables: 'One 45-second reel and three stories',
    deliveryDays: 7,
    validDays: 5,
    message: 'Happy to do it — can we shoot on Saturday afternoon instead?',
  },
});
check(
  counter.status === 200 && counter.body.status === 'countered' && !counter.body.chatUnlocked,
  'creator counteroffer: countered, chat still closed',
  counter.body,
);
const afterCounter = await balance();
check(
  afterCounter.reserved === afterSend.reserved && afterCounter.balance === afterSend.balance,
  'counter keeps the credit locked (ADR-0006)',
  afterCounter,
);
const early = await call('POST', `/chat/proposal/${sent.body.proposalId}/messages`, {
  token: brand,
  body: { text: 'Can we talk first?' },
});
check(early.status === 403, 'chat locked while countered', early.body);

const takeCounter = await call('POST', `/proposals/${sent.body.proposalId}/counter/accept`, { token: brand });
check(takeCounter.status === 200 && takeCounter.body.chatUnlocked, 'brand accepts counter', takeCounter.body);
const afterTake = await balance();
check(afterTake.reserved === base.reserved, 'reservation consumed on brand accept', afterTake);

const chat = await call('POST', `/chat/proposal/${sent.body.proposalId}/messages`, {
  token: brand,
  body: { text: 'Saturday works for us. See you then!' },
});
check(chat.status === 201, 'chat open after counter accepted', chat.body);

const mine = await call('GET', '/proposals?limit=50', { token: brand });
const row = mine.body.proposals.find((p) => p.id === sent.body.proposalId);
check(row?.counteroffer?.cashPaise === 1200000, 'brand sees counteroffer');
check(row?.contact === null, 'no contact without a grant');

// --- decline releases
const s2 = await call('POST', '/proposals', {
  token: brand,
  headers: { 'Idempotency-Key': key() },
  body: { creatorId: c2.id, briefText: BRIEF },
});
check([200, 201].includes(s2.status), 'second request sent', s2.body);
const dec = await call('POST', `/proposals/${s2.body.proposalId}/decline`, { token: creatorTokens[c2.id] });
check(dec.status === 200, 'creator declines', dec.body);

// --- withdraw releases
const s3 = await call('POST', '/proposals', {
  token: brand,
  headers: { 'Idempotency-Key': key() },
  body: { creatorId: c3.id, briefText: BRIEF },
});
check([200, 201].includes(s3.status), 'third request sent', s3.body);
const wd = await call('POST', `/proposals/${s3.body.proposalId}/withdraw`, { token: brand });
check(wd.status === 200, 'brand withdraws', wd.body);

// --- denials
const noKey = await call('POST', '/proposals', { token: brand, body: { creatorId: c3.id, briefText: BRIEF } });
check(noKey.status === 400, 'missing Idempotency-Key → 400');
const creatorWithdraw = await call('POST', `/proposals/${s3.body.proposalId}/withdraw`, {
  token: creatorTokens[c3.id],
});
check(creatorWithdraw.status === 403, 'creator cannot withdraw → 403');
const brandRecon = await call('GET', '/admin/credit-reconciliation', { token: brand });
check(brandRecon.status === 403, 'brand cannot read admin reconciliation → 403');
const escrow = await call('POST', '/deals/escrow', {
  token: brand,
  body: { proposalId: sent.body.proposalId, amountPaise: 500000 },
});
check(escrow.status === 403, 'escrow disabled → 403');

// --- ledger integrity
const recon = await call('GET', '/admin/credit-reconciliation', { token: admin });
check(recon.status === 200 && recon.body.ok === true, 'admin reconciliation: zero mismatches', recon.body);

console.log(`\n${passed} checks passed`);
