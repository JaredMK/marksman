// Refresh and Audible: three entirely different lineups, once per side and drive, and a change of lineup after the reveal.
// Vs the computer (offense and defense, and the computer's own), Pass & play, live online (two pages), and the admin limits. SHOTS=dir also writes screenshots.
const assert = require('node:assert/strict');
const { open, act, autoPlay, sleep, ORIGIN } = require('./lib');
const shot = async (page, n) => { if (process.env.SHOTS) { await sleep(700); await page.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); } };
const pp = { sq: [0, 1], nm: ['Family', 'Friends'] }, base = { win: 'tds', score: [0, 0], down: 1, los: 20 };
const save = (mode, game) => ({ turkeybowl: '{"tutDone":true}', 'turkeybowl.game': JSON.stringify({ v: 1, mode, game: { ...base, ...game }, pp: mode === 'pvp' ? pp : null }) });
const cpu = (offense, extra) => save('cpu', { teams: ['pie', 'gravy'], cpu: { side: 1, level: 'medium' }, offense, ...extra });
const names = (page, k) => page.evaluate(k => BB.ui[k].map(f => f.name), k), st = page => page.evaluate(() => ({ ph: BB.ui.phase, used: BB.game.used, off: BB.ui.offPlan && BB.ui.offPlan.form, def: BB.ui.defPlan && BB.ui.defPlan.form }));
const has = (page, a) => page.evaluate(a => [...document.querySelectorAll(`[data-a="${a}"]`)].some(b => b.offsetParent && !b.disabled), a);
const ph = (page, p) => page.waitForFunction(p => BB.ui.phase === p, p, { timeout: 15000 });
async function game(seedStorage, steps, cpuDoes = [false, false]) {      // cpuDoes: make the computer always (or never) refresh and call audibles; null = its own judgment
  const t = await open({ seedStorage }); try { await t.page.evaluate(([r, a]) => { if (r != null) BB.AI.wantsRefresh = () => r; if (a != null) BB.AI.pickAudible = (s, l, los, d, forms, cur) => a ? (cur + 1) % 3 : -1; }, cpuDoes); await act(t.page, 'saveGo'); await steps(t.page); assert.deepEqual(t.errors, []); } finally { await t.browser.close(); } }
async function refresh(page, k) { const a = await names(page, k); await act(page, 'refresh'); await page.waitForFunction(() => BB.ui.phase !== 'wait'); const b = await names(page, k); assert.equal(new Set(a.concat(b)).size, a.length + 3, 'three entirely different lineups'); return b; }
async function offense() {
  await game(cpu(0), async page => {
    await ph(page, 'formOff'); await shot(page, 'offense-pick'); await refresh(page, 'offForms');
    assert.equal(await has(page, 'refresh'), false); await shot(page, 'offense-refreshed');
    await act(page, 'form', 1); await act(page, 'lockForm'); await ph(page, 'planOff'); const a = await st(page); await shot(page, 'offense-plan');
    await act(page, 'audible'); await shot(page, 'offense-audible-same'); await act(page, 'lockForm');      // never mind: nothing is spent
    assert.deepEqual(await st(page), { ...a, ph: 'planOff' });
    await act(page, 'preset', 'go'); await act(page, 'audible'); await act(page, 'form', 2); await shot(page, 'offense-audible'); await act(page, 'lockForm');
    const b = await st(page); assert.equal(b.ph, 'planOff'); assert.notEqual(b.off, a.off); assert.equal(b.def, a.def); assert.deepEqual(b.used, { refresh: [1, 0], audible: [1, 0] });
    assert.ok(await page.evaluate(() => BB.ui.offPlan.players.every(p => !p.assign) && BB.ui.defPlan.players.every(p => p.assign)));
    assert.equal(await has(page, 'audible'), false); await shot(page, 'offense-after');
    await autoPlay(page, () => BB.ui.phase === 'result'); const r = await page.evaluate(() => ({ o: BB.game.offense, u: BB.game.used, s: JSON.parse(localStorage['turkeybowl.game']).game.used }));
    assert.deepEqual(r.u, r.o === 0 ? { refresh: [1, 0], audible: [1, 0] } : { refresh: [0, 0], audible: [0, 0] }); assert.deepEqual(r.s, r.u);
    assert.equal(await page.evaluate(() => { const B = BB.game; B.offense = 0; B.down = BB.CONFIG.rules.downs; B.los = 20; B.used = { refresh: [1, 1], audible: [1, 0] }; BB.applyResult({ type: 'incomplete', t: 1 }); return JSON.stringify(B.used); }), '{"refresh":[0,0],"audible":[0,0]}');
  });
}
async function defense() {
  await game(cpu(1), async page => {
    await ph(page, 'formDef'); await refresh(page, 'defForms'); await act(page, 'lockForm'); await ph(page, 'planDef'); const a = await st(page);
    await act(page, 'dmode', 1); await act(page, 'audible'); await act(page, 'form', 1); await shot(page, 'defense-audible'); await act(page, 'lockForm');
    const b = await st(page); assert.equal(b.ph, 'planDef'); assert.notEqual(b.def, a.def); assert.equal(b.off, a.off); assert.deepEqual(b.used, { refresh: [1, 0], audible: [1, 0] });
    await autoPlay(page, () => BB.ui.phase === 'result');
  });
}
async function computer() {
  for (const offense of [0, 1]) await game(cpu(offense), async page => {      // it wants to every time, and still gets one of each per drive
    const [mineForm, plan, k] = offense ? ['formDef', 'planDef', 'offForms'] : ['formOff', 'planOff', 'defForms']; await ph(page, mineForm); const dealt = offense ? null : await names(page, k);
    if (offense) await shot(page, 'cpu-refresh'); await act(page, 'lockForm'); await ph(page, plan); await shot(page, offense ? 'cpu-audible-offense' : 'cpu-audible-defense');
    const now = await names(page, k); if (dealt) assert.equal(new Set(dealt.concat(now)).size, 6); assert.deepEqual((await st(page)).used, { refresh: [0, 1], audible: [0, 1] });
    assert.equal(await page.evaluate(o => { const u = BB.ui; return o ? u.offPlan.form === u.offForms[u.offPick].name : u.defPlan.form === u.defForms[u.defPick].name && u.defPlan.players.every(p => p.assign); }, offense), true);
    await page.waitForFunction(() => [...document.querySelectorAll('[data-a="audible"]')].some(b => b.offsetParent), null, { timeout: 8000 });
    await act(page, 'audible'); const i = await page.evaluate(() => (BB.ui.aud.from + 1) % 3); await act(page, 'form', i); await act(page, 'lockForm'); assert.deepEqual((await st(page)).used, { refresh: [0, 1], audible: [1, 1] });
    await autoPlay(page, () => BB.ui.phase === 'result');
  }, [true, true]);
  await game(cpu(1, { cfg: { settings: { refreshPerDrive: 0, audiblePerDrive: 0 } } }), async page => { await ph(page, 'formDef'); await act(page, 'lockForm'); await ph(page, 'planDef'); assert.deepEqual((await st(page)).used, { refresh: [0, 0], audible: [0, 0] }); }, [true, true]);
}
async function limits() {
  await game(cpu(0, { cfg: { settings: { refreshPerDrive: 0, audiblePerDrive: 0 } } }), async page => { await ph(page, 'formOff'); assert.equal(await page.locator('[data-a="refresh"]').count(), 0); await act(page, 'lockForm'); await ph(page, 'planOff'); assert.equal(await has(page, 'audible'), false); });
  await game(cpu(0, { cfg: { settings: { refreshPerDrive: 2, audiblePerDrive: 2 } } }), async page => { await ph(page, 'formOff'); await shot(page, 'limit-two'); const a = await names(page, 'offForms'), b = await refresh(page, 'offForms'), c = await refresh(page, 'offForms');
    assert.equal(new Set([...a, ...b, ...c]).size, 9); assert.equal(await has(page, 'refresh'), false); await act(page, 'lockForm'); await ph(page, 'planOff'); await shot(page, 'limit-two-plan'); for (const i of [1, 2]) { await act(page, 'audible'); await act(page, 'form', i); await act(page, 'lockForm'); } assert.equal(await has(page, 'audible'), false); });
  await game(cpu(0, { used: { refresh: [1, 0], audible: [1, 0] } }), async page => { await ph(page, 'formOff'); assert.equal(await has(page, 'refresh'), false); });      // a saved game remembers what was used
}
async function passPlay() {
  await game(save('pvp', { teams: ['pp0', 'pp1'], offense: 0 }), async page => {
    await autoPlay(page, () => BB.ui.phase === 'planOff'); const jobs = () => page.evaluate(() => JSON.stringify(BB.ui.defPlan.players.map(p => p.assign))), a = await st(page), j = await jobs();
    await act(page, 'audible'); await act(page, 'form', 1); await act(page, 'lockForm'); assert.equal((await st(page)).ph, 'cover'); await shot(page, 'passplay-cover');
    await act(page, 'coverGo'); const b = await st(page); assert.equal(b.ph, 'planDef'); assert.notEqual(b.off, a.off); assert.equal(await jobs(), j, 'the defense keeps its assignments'); await shot(page, 'passplay-defense');
    await act(page, 'lock'); await act(page, 'coverGo'); assert.equal((await st(page)).ph, 'planOff'); await autoPlay(page, () => BB.ui.phase === 'result');
  });
}
async function live() {
  const t = await open({ seedStorage: { turkeybowl: '{"tutDone":true}' } }), ctx = t.page.context(), errs = [];
  try {
    const host = t.page, guest = await ctx.newPage(); guest.on('pageerror', e => errs.push(String(e)));
    await host.goto(`${ORIGIN}/marksman/play/?transport=bc`); await host.waitForFunction(() => window.BB && BB.ui); await act(host, 'friend'); await act(host, 'netHost'); await host.waitForFunction(() => BB.ui.net && BB.ui.net.code);
    await guest.goto(`${ORIGIN}/marksman/play/?transport=bc&room=${await host.evaluate(() => BB.ui.net.code)}`); await guest.waitForFunction(() => window.BB && BB.ui); await act(guest, 'netJoin');
    const forms = () => Promise.all([host, guest].map(p => autoPlay(p, () => /^form/.test(BB.ui.phase)))); await forms();
    const role = p => p.evaluate(() => BB.ui.phase === 'formOff' || BB.ui.phase === 'planOff' ? 'off' : 'def');
    for (const p of [host, guest]) await refresh(p, (await role(p)) + 'Forms');
    for (const p of [host, guest]) await act(p, 'lockForm'); for (const p of [host, guest]) await p.waitForFunction(() => /^plan/.test(BB.ui.phase));
    const lockIn = p => autoPlay(p, () => BB.ui.phase === 'wait'), plan = p => p.evaluate(() => [BB.ui.offPlan.form, BB.ui.defPlan.form]);
    for (const [caller, other] of [[guest, host], [host, guest]]) {      // each calls one after the other has locked in: the other is back to planning with its own plan intact
      await lockIn(other); const mineK = (await role(caller)) === 'off' ? 0 : 1, a = await plan(caller), keep = await other.evaluate(k => JSON.stringify(BB.ui[k].players.map(p => p.assign)), mineK ? 'offPlan' : 'defPlan');
      await caller.waitForFunction(() => [...document.querySelectorAll('[data-a="audible"]')].some(b => b.offsetParent), null, { timeout: 8000 });      // the "switched to" line covers the steps for a moment
      await act(caller, 'audible'); const cur = await caller.evaluate(() => BB.ui.aud.from); await act(caller, 'form', (cur + 1) % 3); await act(caller, 'lockForm');
      await other.waitForFunction(() => /^plan/.test(BB.ui.phase)); await caller.waitForFunction(() => /^plan/.test(BB.ui.phase)); const b = await plan(caller);
      assert.notEqual(b[mineK], a[mineK]); assert.equal(b[1 - mineK], a[1 - mineK]); assert.deepEqual(await plan(other), b);
      assert.equal(await other.evaluate(k => JSON.stringify(BB.ui[k].players.map(p => p.assign)), mineK ? 'offPlan' : 'defPlan'), keep); assert.equal(await has(caller, 'audible'), false);
      await shot(other, 'live-other-' + (other === host ? 'host' : 'guest'));
    }
    assert.deepEqual(await host.evaluate(() => BB.game.used), { refresh: [1, 1], audible: [1, 1] }); assert.deepEqual(await guest.evaluate(() => BB.game.used), { refresh: [1, 1], audible: [1, 1] });
    await Promise.all([host, guest].map(p => autoPlay(p, () => BB.ui.phase === 'play' || BB.ui.phase === 'result'))); assert.deepEqual(await plan(host), await plan(guest));
    assert.deepEqual(t.errors.concat(errs), []);
  } finally { await t.browser.close(); }
}
(async () => { await Promise.all([offense, defense, computer, limits, passPlay, live].map(f => f().then(() => console.log('  ok ' + f.name)))); console.log('PASS refresh and audible: vs computer, its own calls, Pass & play, live, admin limits'); })().catch(e => { console.error(e); process.exit(1); });
