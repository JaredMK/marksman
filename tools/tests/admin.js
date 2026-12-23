// The admin page against a made-up database: the numbers on Stats, naming a player, and what Settings saves. Also checks that every setting
// has the same range and default as the game's own list (RULES.SPEC). Nothing reaches the real database. SHOTS=dir also writes screenshots.
const { chromium } = require('playwright'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), ORIGIN = 'http://tb.test', read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ago = (d, m = 0) => { const t = new Date(); t.setHours(12, 0, 0, 0); return new Date(+t - d * 864e5 + m * 6e4).toISOString(); };

function madeUp() {
  const db = { admins: [{ email: 'a@b.c' }], events: [], v_games: [], v_players: [], player_labels: [{ player_id: 'tester00', nickname: null, is_me: true }],
    game_config: [{ profile: 'live', version: 4, updated_at: ago(3), settings: { runoff: 20, liveThrow: true, somethingNew: 7 } }, { profile: 'beta', version: 2, updated_at: ago(3), settings: {} }] };
  const game = (id, pid, d, plays, o = {}) => {
    db.v_games.push({ game_id: id, player_id: pid, started_at: ago(d), mode: 'cpu', difficulty: 'hard', finished: false, winner: null, score_me: null, score_opp: null, plays, dev: false, ...o });
    for (let i = 1; i <= plays; i++) db.events.push({ id: db.events.length, type: 'play', player_id: pid, game_id: id, client_ts: ago(d, i), created_at: ago(d, i), data: { play_no: i, me_off: i % 2 === 1, off_call: 'quick', off_formation: i % 2 ? 'Trips' : 'Wall', def_formation: i % 2 ? 'Box' : 'Press', yards: 4, plan_ms: 9000, result: 'gain', down: 1, distance: 10, ...(o.dev ? { dev: true } : {}) } });
  };
  game('g1', 'annie001', 1, 20, { finished: true, winner: 'me', score_me: 3, score_opp: 1 }); game('g2', 'annie001', 3, 18, { finished: true, winner: 'opp', score_me: 0, score_opp: 3 });
  game('g3', 'bobby002', 2, 4); game('g4', 'bobby002', 2, 0); game('g0', 'annie001', 20, 6); game('g5', 'annie001', 9, 10); game('g6', 'tester00', 1, 12); game('g7', 'bobby002', 1, 9, { dev: true });
  db.events.push({ ...db.events[0], id: 9999 });      // sent twice
  for (const [p, ref, plays] of [['annie001', 'g', 48], ['bobby002', null, 4], ['tester00', null, 12], ['opened03', null, 0]]) db.v_players.push({ player_id: p, ref, first_seen: ago(9), last_seen: ago(1), sessions: 1, games_started: 1, games_finished: 0, plays });
  return db;
}
// a stand-in for supabase-js: just the calls the page makes, over window.DB
function fake() {
  window.WRITES = [];
  const from = t => { const f = [], q = { sel() { return DB[t].filter(r => f.every(x => x(r))); } }; let up = null;
    Object.assign(q, { select: () => q, order: () => q, limit: () => q, is: () => q, eq: (k, v) => (f.push(r => r[k] === v), q), gte: (k, v) => (f.push(r => r[k] >= v), q), range: (a, b) => Promise.resolve({ data: q.sel().slice(a, b + 1), error: null }),
      update: o => (up = o, q), upsert: o => { WRITES.push([t, o]); return Promise.resolve({ error: null }); },
      then: (ok, no) => { const rows = q.sel(); if (up) { rows.forEach(r => { Object.assign(r, up); r.version++; }); WRITES.push([t, up, rows.length]); } return Promise.resolve({ data: structuredClone(rows), error: null }).then(ok, no); } }); return q; };
  const session = { user: { email: 'a@b.c' } };
  window.supabase = { createClient: () => ({ from, auth: { getSession: async () => ({ data: { session } }), onAuthStateChange() {}, signOut: async () => {}, signInWithOtp: async () => ({}) } }) };
}
async function open(db, width = 390) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 2 }), errors = []; page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(String(e))); page.on('dialog', d => d.accept());
  await page.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(ORIGIN)) return r.fulfill({ contentType: 'text/javascript', body: '' });
    const f = new URL(u).pathname.replace(/^\/marksman\//, '').replace(/\/$/, '/index.html'); return fs.existsSync(path.join(ROOT, f)) ? r.fulfill({ body: read(f), contentType: f.endsWith('.css') ? 'text/css' : 'text/html' }) : r.fulfill({ status: 404, body: '' }); });
  await page.addInitScript(d => { window.DB = d; }, db); await page.addInitScript(fake);
  await page.goto(ORIGIN + '/marksman/admin/'); await page.waitForSelector('#period');
  return { browser, page, errors };
}
module.exports = { open };

async function main() {
  // the two lists of settings agree
  const spec = {}; const src = read('play/index.html'), block = src.slice(src.indexOf('const SPEC = {'), src.indexOf("}, WINS = ['score'"));
  for (const m of block.matchAll(/(\w+): \[(\d+), (\d+), (\d+), /g)) spec[m[1]] = m.slice(2, 5).map(Number);
  const { browser, page, errors } = await open(madeUp());
  const mine = await page.evaluate(() => Object.fromEntries(GROUPS.flatMap(g => g.s).map(s => [s.k, s.on != null ? [0, 1, s.on] : [s.min, s.max, s.d]])));
  assert.ok(Object.keys(spec).length >= 11, 'found the game\'s list');
  for (const k in spec) assert.deepEqual(mine[k], spec[k], k + ' matches the game');
  for (const k in mine) assert.ok(spec[k] || k.startsWith('async'), k + ' is a setting the game reads');

  const text = () => page.innerText('#view'), shot = n => process.env.SHOTS && page.screenshot({ path: path.join(process.env.SHOTS, n + '.png'), fullPage: true });
  // stats: a repeated play, a dev game, a marked player and a game with no plays all stay out of the headline
  let t = await text(); await shot('stats');
  assert.match(t, /2 people played 3 games in the last 7 days, up from 1 game in the 7 days before/);
  assert.match(t, /67%\s+of games finished/); assert.match(t, /Hard\s+won 1 of 2 \(50%\)/); assert.match(t, /Left before the first play\s+1 \(25%\)/);
  await page.click('summary'); t = await text(); assert.match(t, /42 plays\./); assert.match(t, /Trips/); assert.doesNotMatch(t, /Wall/);      // the computer's formation
  assert.equal(await page.isChecked('#notest'), true); await page.click('#notest'); await page.waitForFunction(() => /3 people played 4 games/.test(document.querySelector('#view').innerText));
  await page.reload(); await page.waitForSelector('#notest'); assert.equal(await page.isChecked('#notest'), false, 'the choice is remembered'); await page.click('#notest'); await page.waitForFunction(() => /2 people played 3 games/.test(document.querySelector('#view').innerText));
  await page.click('[data-v="0"]'); await page.waitForFunction(() => /played 5 games since/.test(document.querySelector('#view').innerText));

  // players: only those who played, then a name saved
  await page.click('[data-t="players"]'); await page.waitForSelector('#lform'); t = await text(); await shot('players');
  assert.match(t, /2 devices/); assert.match(t, /1-1 vs computer/); assert.doesNotMatch(t, /\(ed03\)/);
  // the Tester box: mark one, unmark another, and the name survives
  const tick = async (id, word) => { await page.evaluate(i => document.querySelector(`[data-t="${i}"]`).click(), id); await page.waitForFunction(w => document.querySelector('#tmsg').textContent.includes(w), word); };
  assert.match(t, /Opened it but never played \(1\)/); assert.match(t, /Testers \(1\)/);
  await tick('tester00', 'no longer'); await tick('annie001', 'is now'); await tick('annie001', 'no longer');
  assert.deepEqual(await page.evaluate(() => WRITES.filter(w => w[0] === 'player_labels').map(w => [w[1].player_id, w[1].is_me])), [['tester00', false], ['annie001', true], ['annie001', false]]);
  await page.click('[data-p="annie001"]'); await page.fill('#nick', 'Annie'); await page.click('#pf button'); await page.waitForFunction(() => document.querySelector('#view h2').textContent === 'Annie'); await shot('player');
  await page.click('[data-g="g1"]'); await page.waitForFunction(() => /On offense: quick pass/.test(document.querySelector('#view').innerText)); await shot('game');

  // settings: only changes are saved, an unknown setting is kept, a bad number can't be saved, and a stale page can't overwrite
  await page.click('[data-t="settings"]'); await page.waitForSelector('#f-runoff'); assert.equal(await page.isVisible('#save'), false);
  await page.fill('#f-clockMin', '99'); assert.equal(await page.isDisabled('#put'), true);
  await page.fill('#f-clockMin', '10'); await page.fill('#f-runoff', '35'); assert.match(await page.innerText('#diff'), /Game clock: 15 min to 10 min\s+Clock used between plays: 20 sec to 35 sec/); await shot('settings');
  await page.click('#f-liveThrow'); assert.equal(await page.isVisible('#set-liveThrowPct'), false); await page.click('#f-liveThrow');
  await page.click('#put'); await page.waitForFunction(() => document.querySelector('#smsg').textContent === 'Saved to the main site.');
  assert.deepEqual(await page.evaluate(() => DB.game_config[0].settings), { liveThrow: true, somethingNew: 7, clockMin: 10 });
  await page.evaluate(() => { DB.game_config[0].version++; }); await page.fill('#f-clockMin', '12'); await page.click('#put'); await page.waitForFunction(() => /Not saved/.test(document.querySelector('#smsg').textContent));
  assert.equal(await page.evaluate(() => DB.game_config[0].settings.clockMin), 10);
  await page.click('[data-v="beta"]'); await page.waitForFunction(() => document.querySelector('[data-v="beta"]').classList.contains('on') && document.querySelector('#f-runoff').value === '35'); assert.equal(await page.locator('#f-asyncTds').count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'nothing runs off the side of a phone');
  assert.deepEqual(errors, []); await browser.close(); console.log('PASS');
}
if (require.main === module) main().catch(e => { console.error('FAIL', e); process.exit(1); });
