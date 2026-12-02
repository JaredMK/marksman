// Experiment 12 — players and stats (analysis/PLAYERS.md is written from this).
//   node analysis/12_players.js stats [workers=4]            what a 2-point edge in each stat does, play by play    -> out/12_stats.md
//   node analysis/12_players.js coach [workers=4] [games=60] coaching against stats, drafting against random         -> out/12_coach.md
//   node analysis/12_players.js tourney [workers=4] [n=200]  drafts and tournaments: no silver bullet, which builds win -> out/12_tourney.md
//   node analysis/12_players.js ladder [workers=4] [games=24] the AI levels with their own drafts                     -> out/12_ladder.md
'use strict';
const L = require('./lib.js'), { B, A, C, f1 } = L, { game } = require('./pgame.js'), D = B.DRAFT, ST = B.STATS;
const adj = s => s.int ? -15 : s.yards, pc = v => Math.round(100 * v) + '%', mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const flat = (v, over) => ({ id: 'x', num: 0, name: 'x', nick: '', stats: Object.assign(Object.fromEntries(ST.map(k => [k, v])), over || {}), look: {} });
const team = fn => [0, 1, 2, 3].map(i => Object.assign(B.simPlayer(flat(3, fn(i))), { name: '#' + i }));
const PASS = A.OFF_PLAYS.filter(p => p.pass).map(p => p.id), RUN = A.OFF_PLAYS.filter(p => !p.pass).map(p => p.id);

/* ---------- stats: one stat moved on the players it matters for, everything else a 3 ---------- */
const CASES = [      // [stat, who changes (label, side, which slots), plays, metrics shown]
  ['speed', 'the three receivers and backs', 'off', i => i > 0, 'all'], ['speed', 'all four defenders', 'def', () => true, 'all'],
  ['throwing', 'the quarterback', 'off', i => i === 0, 'pass'], ['catching', 'the three receivers', 'off', i => i > 0, 'pass'],
  ['blocking', 'the three non-quarterbacks, on plays with a blocker', 'off', i => i > 0, 'blk'], ['blocking', 'all four defenders (shedding blocks), on plays with a blocker', 'def', () => true, 'blk'], ['coverage', 'all four defenders', 'def', () => true, 'pass'], ['tackling', 'all four defenders', 'def', () => true, 'all'],
];
function statJob({ ci, v, ofN }) {
  const [stat, , side, who, plays] = CASES[ci], T = team(i => who(i) ? { [stat]: v } : null), N = team(() => null), oT = side === 'off' ? T : N, dT = side === 'def' ? T : N, of = L.offForm(ofN), o = { n: 0, y: 0, ay: 0, pn: 0, comp: 0, int: 0, bu: 0, sack: 0, td: 0, rn: 0, ry: 0, py: 0, deep: 0, dn: 0, bz: 0, bzn: 0, bzSack: 0 };
  for (const dF of B.DEF_FORMS) { const df = L.defForm(dF.name);
    A.OFF_PLAYS.forEach((pl, oi) => { if (plays === 'pass' && !pl.pass) return; const op = A.offPlan(oi, of, df.pts, L.LOS, L.ON); if (!op || (plays === 'blk' && !op.players.some(q => q.assign && q.assign.type === 'block'))) return;
      A.DEF_PLAYS.forEach((dl, di) => { const r = B.runPlay(op, A.defPlan(di, df, of.pts, L.LOS, L.DN), L.LOS, { lite: true, offTeam: oT, defTeam: dT }), s = L.score(r.result, L.LOS, 1), blitz = dl.cat === 'pressure' || dl.cat === 'blitz';
        o.n++; o.y += s.yards; o.ay += adj(s); if (s.td) o.td++;
        if (pl.pass) { o.pn++; o.py += s.yards; if (!s.inc && !s.int && !s.sack) o.comp++; if (s.int) o.int++; if (s.inc && r.result.why === 'breakup') o.bu++; if (s.sack) o.sack++; if (pl.cat === 'deep') { o.dn++; o.deep += s.yards; } if (blitz) { o.bzn++; o.bz += s.yards; if (s.sack) o.bzSack++; } }
        else { o.rn++; o.ry += s.yards; } }); }); }
  return { ci, v, o };
}
/* ---------- coach: games between named set-ups ---------- */
function coachJob({ a, b, games, seed, tag }) {      // a, b: { level, squad, legs }
  const rng = B.rngMake(seed); let w = 0, ya = 0, pa = 0, yb = 0, pb = 0;
  for (let k = 0; k < games; k++) { const r = game([a, b], [a.squad, b.squad], rng, k % 2, [a.legs || null, b.legs || null]); if (r.winner === 0) w++; ya += r.st[0].yards; pa += r.st[0].plays; yb += r.st[1].yards; pb += r.st[1].plays; }
  return { tag, games, w, ya, pa, yb, pb };
}
// the strongest and the weakest sensible team out of all 32, by the draft rating (weakest: still has someone who can throw a little)
function extremes() {
  const ids = B.PLAYERS.map(p => p.id), best = [], worst = [];
  for (let k = 0; k < 4; k++) best.push(ids.filter(i => !best.includes(i)).sort((x, y) => D.rating(best.concat(y)) - D.rating(best.concat(x)))[0]);
  for (let k = 0; k < 4; k++) worst.push(ids.filter(i => !worst.includes(i) && !best.includes(i)).sort((x, y) => D.rating(worst.concat(x)) - D.rating(worst.concat(y)))[0]);
  if (!worst.some(i => B.PLAYER[i].stats.throwing >= 2)) worst[3] = ids.filter(i => !best.includes(i) && !worst.includes(i) && B.PLAYER[i].stats.throwing === 2).sort((x, y) => D.worth(B.PLAYER[x]) - D.worth(B.PLAYER[y]))[0];
  return { best: D.lineup(best), worst: D.lineup(worst) };
}
/* ---------- tourney: draft, feed, single elimination; every team coached the same ---------- */
const LEGS = 2;      // ladder runs: turkey legs each team gets after the draft
const LEGW = 3, SHUT = 1;      // tourney runs, as the Turkey Bowl's defaults: legs for every win (not the final), more for a shutout
function tourneyJob({ n, seed, coach, drafters }) {
  const rng = B.rngMake(seed), out = [];
  for (let t = 0; t < n; t++) {
    const lv = drafters.slice().sort(() => rng() - 0.5), squads = D.run(lv, rng), legs = squads.map(() => ({})), fl = i => lv[i] === 'random' ? 'easy' : lv[i];
    const games = [], o = squads.map((_, i) => i).sort((a, b) => D.rating(squads[b]) - D.rating(squads[a]) || a - b); let alive = [0, 7, 3, 4, 1, 6, 2, 5].map(k => o[k]);      // seeded 1 v 8 by draft rating, as in the game
    while (alive.length > 1) { const nx = []; for (let k = 0; k < alive.length; k += 2) { const x = alive[k], y = alive[k + 1], r = game([{ level: coach }, { level: coach }], [squads[x], squads[y]], rng, (rng() < 0.5) | 0, [legs[x], legs[y]]), wn = r.winner === 0 ? x : y; games.push([x, y, wn]); nx.push(wn);
      if (alive.length > 2) legs[wn] = D.feed(fl(wn), squads[wn], legs[wn], LEGW + (Math.min(...r.score) === 0 ? SHUT : 0), rng); } alive = nx; }
    out.push({ squads, lv, legs, games, champ: alive[0] });
  }
  return out;
}
exports.work = job => job.kind === 'stat' ? statJob(job) : job.kind === 'coach' ? coachJob(job) : tourneyJob(job);
exports.extremes = extremes;

if (require.main === module) (async () => {
  const mode = process.argv[2] || 'stats', W = +process.argv[3] || 4, pool = require('./par.js').pool;
  if (mode === 'stats') {
    // stat 3 = no stats: the same plays with four 3s a side and with no players at all must be the same plays
    let same = 0, n = 0; const N3 = team(() => null);
    for (const oF of B.OFF_FORMS.slice(0, 5)) for (const dF of B.DEF_FORMS.slice(0, 5)) { const of = L.offForm(oF.name), df = L.defForm(dF.name);
      A.OFF_PLAYS.forEach((pl, oi) => { const op = A.offPlan(oi, of, df.pts, L.LOS, L.ON); if (!op) return; A.DEF_PLAYS.forEach((dl, di) => { const dp = A.defPlan(di, df, of.pts, L.LOS, L.DN), sig = r => JSON.stringify([r.result, r.events.map(e => [e.type, e.t])]);
        n++; if (sig(B.runPlay(op, dp, L.LOS, { offTeam: N3, defTeam: N3 })) === sig(B.runPlay(JSON.parse(JSON.stringify(op)), JSON.parse(JSON.stringify(dp)), L.LOS, {}))) same++; }); }); }
    const FO = process.argv[4] === 'quick' ? B.OFF_FORMS.filter((_, i) => i % 3 === 0) : B.OFF_FORMS, jobs = []; CASES.forEach((c, ci) => { for (const v of [1, 3, 5]) for (const f of FO) jobs.push({ kind: 'stat', ci, v, ofN: f.name }); });
    const res = await pool(__filename, jobs, W), sum = (ci, v) => { const t = {}; for (const r of res) if (r.ci === ci && r.v === v) for (const k in r.o) t[k] = (t[k] || 0) + r.o[k]; return t; };
    const rows = []; CASES.forEach(([stat, whoL, side, , plays], ci) => { const a = sum(ci, 1), m = sum(ci, 3), z = sum(ci, 5), sg = v => (v >= 0 ? '+' : '') + f1(v);
      const line = (label, f, fmt = f1, dfmt = sg, scale = 1) => rows.push([`${stat}: ${whoL}`, label, fmt(f(a)), fmt(f(m)), fmt(f(z)), dfmt((f(z) - f(m)) * scale)]);
      const pts = v => (v >= 0 ? '+' : '') + Math.round(v) + ' pts';
      line(`yards per play (${plays === 'pass' ? 'passes' : plays === 'blk' ? 'plays with a blocker' : 'all plays'})`, o => o.y / o.n);
      if (stat !== 'blocking' && stat !== 'tackling') line('completion rate', o => o.comp / o.pn, pc, pts, 100);
      if (stat === 'throwing') { line('yards per deep pass', o => o.deep / o.dn); line('yards per pass against a blitz', o => o.bz / o.bzn); }
      if (stat === 'catching' || stat === 'coverage') line('passes broken up or intercepted', o => (o.bu + o.int) / o.pn, pc, pts, 100);
      if (stat === 'coverage') line('interceptions', o => o.int / o.pn, v => (100 * v).toFixed(1) + '%', v => (v >= 0 ? '+' : '') + v.toFixed(1) + ' pts', 100);
      if (stat === 'blocking') { line('yards per run', o => o.ry / o.rn); line('sack rate against a blitz', o => o.bzSack / o.bzn, pc, pts, 100); }
      if (stat === 'tackling' || (stat === 'speed')) line('yards per run', o => o.ry / o.rn);
      if (stat === 'tackling') line('touchdown rate', o => o.td / o.n, pc, pts, 100); });
    L.out('12_stats.md', `## 12a. What each stat does\n\nEvery formation pairing, play and call from the ${L.LOS}, with every player a 3 except the ones named, who are all moved to 1, 3 or 5. The last column is the 2-point edge: 5 against 3.\n\n` +
      `**Stat 3 is no stats at all:** ${same} of ${n} plays were identical, event for event, with four 3s on each side and with stat-less players.\n\n` + L.table(['Stat moved on', 'Measure', 'At 1', 'At 3', 'At 5', '5 vs 3'], rows) + '\n');
  }
  if (mode === 'coach') {
    const games = +process.argv[4] || 60, per = 6, E = extremes(), jobs = [], add = (tag, a, b) => { for (let k = 0; k < games / per; k++) jobs.push({ kind: 'coach', tag, a, b, games: per, seed: 9000 + jobs.length * 7 }); };
    const mid = D.lineup(['mom', 'alex', 'kim', 'sam']);
    add('coach', { level: 'medium', squad: E.worst }, { level: 'easy', squad: E.best });                 // good coach, weakest team, against the playbook coach with the strongest
    add('coachEven', { level: 'medium', squad: mid }, { level: 'easy', squad: mid });                     // the same players on both sides: what coaching alone is worth
    add('statsOnly', { level: 'medium', squad: E.best }, { level: 'medium', squad: E.worst });           // the same coach on both sides: what the players alone are worth
    // drafting: in one 8-team draft, four seats draft at a level and four at random; each level-drafted team then plays one random-drafted team (many drafts, so one lucky pool doesn't decide it)
    for (const lv of ['hard', 'medium', 'easy']) for (let d = 0; d < Math.ceil(games / 4); d++) { const rng = B.rngMake(700 + d * 13 + lv.length * 101), lvl = [lv, 'random', lv, 'random', 'random', lv, 'random', lv], S = D.run(lvl, rng);
      const smart = S.filter((_, i) => lvl[i] === lv), rnd = S.filter((_, i) => lvl[i] === 'random'); smart.forEach((a, i) => jobs.push({ kind: 'coach', tag: 'draft-' + lv, a: { level: 'medium', squad: a }, b: { level: 'medium', squad: rnd[(i + d) % 4] }, games: 1, seed: 8000 + d * 100 + i * 10 + lv.length * 1000 })); }
    const res = await pool(__filename, jobs, W), agg = tag => res.filter(r => r.tag === tag).reduce((t, r) => ({ g: t.g + r.games, w: t.w + r.w, ya: t.ya + r.ya, pa: t.pa + r.pa, yb: t.yb + r.yb, pb: t.pb + r.pb }), { g: 0, w: 0, ya: 0, pa: 0, yb: 0, pb: 0 });
    const nm = s => s.map(i => `${B.PLAYER[i].name} (${ST.map(k => B.PLAYER[i].stats[k]).join('')})`).join(', '), row = (label, t) => [label, t.g, pc(t.w / t.g), f1(t.ya / t.pa), f1(t.yb / t.pb)];
    // a good call with weaker players against a bad call with stars: every pairing, the weak offense's best play against the strong defense, and the strong offense's plays against the weak defense
    const SB = B.squad(E.best), SW = B.squad(E.worst); let wkBest = 0, stAvg = 0, stWorst = 0, n = 0;
    for (const oF of B.OFF_FORMS) for (const dF of B.DEF_FORMS) { const of = L.offForm(oF.name), df = L.defForm(dF.name), row = (oT, dT) => A.OFF_PLAYS.map((pl, oi) => { const op = A.offPlan(oi, of, df.pts, L.LOS, L.ON); return op ? mean(A.DEF_PLAYS.map((dl, di) => adj(L.score(B.runPlay(op, A.defPlan(di, df, of.pts, L.LOS, L.DN), L.LOS, { lite: true, offTeam: oT, defTeam: dT }).result, L.LOS, 1)))) : null; }).filter(v => v != null);
      const wk = row(SW, SB).sort((x, y) => y - x), st = row(SB, SW).sort((x, y) => y - x); wkBest += mean(wk.slice(0, 3)); stAvg += mean(st); stWorst += mean(st.slice(-5)); n++; }
    L.out('12_coach.md', `## 12b. Coaching against stats, and drafting\n\nStrongest team by the draft rating: ${nm(E.best)}.\nWeakest sensible team: ${nm(E.worst)}.\n(Stats in the order ${ST.join(', ')}.)\n\n` +
      L.table(['Match-up (first side listed is the row)', 'Games', 'First side wins', 'Its yards per play', "Other side's"], [
        row('Medium AI with the weakest team v the playbook coach with the strongest', agg('coach')), row('Medium AI v the playbook coach, same four players each', agg('coachEven')), row('Strongest team v weakest team, Medium AI coaching both', agg('statsOnly')),
        row('Hard-drafted team v random-drafted team, Medium AI coaching both', agg('draft-hard')), row('Medium-drafted v random-drafted', agg('draft-medium')), row('Easy-drafted v random-drafted', agg('draft-easy'))]) +
      `\n\n**A good call with weaker players against a bad call with stars** (adjusted yards per play, averaged over all ${n} formation pairings and every defensive call): the weakest team's three best plays against the strongest team's defense gain ${f1(wkBest / n)}; the strongest team's average play against the weakest defense gains ${f1(stAvg / n)}, and its five worst plays ${f1(stWorst / n)}.\n`);
  }
  if (mode === 'tourney') {
    const N = +process.argv[4] || 200, per = 5, jobs = []; for (let k = 0; k < N / per; k++) jobs.push({ kind: 'tourney', n: per, seed: 4000 + k * 17, coach: 'medium', drafters: ['hard', 'hard', 'medium', 'medium', 'medium', 'easy', 'easy', 'random'] });
    const T = [].concat(...await pool(__filename, jobs, W)), P = {}; B.PLAYERS.forEach(p => P[p.id] = { g: 0, w: 0, titles: 0, finals: 0 });
    const build = s => { const t = Object.fromEntries(ST.map(k => [k, s.reduce((a, i) => a + B.PLAYER[i].stats[k], 0)])), d = t.coverage + t.tackling, arm = Math.max(...s.map(i => B.PLAYER[i].stats.throwing));
      return t.speed >= 13 ? 'speed-heavy' : d >= 22 ? 'defense-first' : t.blocking >= 12 ? 'big and physical' : arm >= 5 && t.catching >= 11 ? 'air attack' : 'balanced'; }, BU = {};
    const byLv = {}; let n = 0;
    for (const t of T) { n++; t.squads.forEach((s, i) => { const b = build(s), u = BU[b] = BU[b] || { teams: 0, titles: 0, g: 0, w: 0 }; u.teams++; if (i === t.champ) { u.titles++; s.forEach(id => P[id].titles++); } const l = byLv[t.lv[i]] = byLv[t.lv[i]] || { teams: 0, titles: 0, g: 0, w: 0 }; l.teams++; if (i === t.champ) l.titles++; });
      for (const [x, y, wn] of t.games) for (const i of [x, y]) { const b = BU[build(t.squads[i])], l = byLv[t.lv[i]]; b.g++; l.g++; if (wn === i) { b.w++; l.w++; } t.squads[i].forEach(id => { P[id].g++; if (wn === i) P[id].w++; }); }
      const last = t.games[t.games.length - 1]; for (const i of [last[0], last[1]]) t.squads[i].forEach(id => P[id].finals++); }
    const rows = B.PLAYERS.map(p => ({ p, wr: P[p.id].w / P[p.id].g, ti: P[p.id].titles / n, g: P[p.id].g })).sort((a, b) => b.ti - a.ti), se = Math.sqrt(0.125 * 0.875 / n);
    const top = rows[0], maxWr = rows.slice().sort((a, b) => b.wr - a.wr)[0], minWr = rows.slice().sort((a, b) => a.wr - b.wr)[0];
    L.out('12_tourney.md', `## 12c. ${n} drafts and tournaments\n\nEight teams, four rounds with a fresh pool of eight each (snake order), seeded by draft rating, single elimination, ${LEGW} turkey legs per win (${SHUT} more for a shutout), the Medium AI coaching every team. Drafters per tournament: two Hard, three Medium, two Easy, one random, in random seats. By chance alone a player wins ${pc(0.125)} of tournaments and 50% of games; with ${n} tournaments the noise on a title share is about +/-${(200 * se).toFixed(0)} points.\n\n` +
      `**No silver bullet.** Most titles: ${top.p.name} on ${pc(top.ti)} of winning teams. Best game record: ${maxWr.p.name} ${pc(maxWr.wr)}; worst: ${minWr.p.name} ${pc(minWr.wr)}. Players above 25% of titles: ${rows.filter(r => r.ti > 0.25).length}; above 60% of games: ${rows.filter(r => r.wr > 0.6).length}.\n\n` +
      L.table(['Player', 'Stats (' + ST.map(k => k.slice(0, 2)).join(' ') + ')', 'Games won', 'On the winning team'], rows.map(r => [`${r.p.name} "${r.p.nick}"`, ST.map(k => r.p.stats[k]).join(' '), pc(r.wr), pc(r.ti)])) +
      `\n\n### Which builds win\n\n` + L.table(['Build', 'Share of teams', 'Share of titles', 'Games won'], Object.entries(BU).sort((a, b) => b[1].teams - a[1].teams).map(([b, u]) => [b, pc(u.teams / (8 * n)), pc(u.titles / n), pc(u.w / u.g)])) +
      `\n\nSpeed-heavy: 13+ team speed. Defense-first: coverage plus tackling 22+. Big and physical: blocking 12+. Air attack: a 5 arm and 11+ catching. Otherwise balanced.\n\n### By who drafted (the coach is the same for all)\n\n` +
      L.table(['Drafter', 'Titles per team entered', 'Games won'], ['hard', 'medium', 'easy', 'random'].filter(k => byLv[k]).map(k => [k, pc(byLv[k].titles / byLv[k].teams), pc(byLv[k].w / byLv[k].g)])) + '\n');
  }
  if (mode === 'ladder') {
    const games = +process.argv[4] || 24, jobs = [], LV = ['easy', 'medium', 'hard'];
    for (let d = 0; d < games; d++) { const rng = B.rngMake(600 + d * 11), lv = ['hard', 'medium', 'easy', 'hard', 'medium', 'easy', 'medium', 'easy'].sort(() => rng() - 0.5), S = D.run(lv, rng), legs = S.map((s, i) => D.feed(lv[i], s, null, LEGS, rng));
      for (const [x, y] of [['hard', 'medium'], ['medium', 'easy'], ['hard', 'easy']]) { const i = lv.indexOf(x), j = lv.indexOf(y); jobs.push({ kind: 'coach', tag: x + '>' + y, a: { level: x, squad: S[i], legs: legs[i] }, b: { level: y, squad: S[j], legs: legs[j] }, games: 1, seed: 5000 + d * 10 + jobs.length }); } }
    const res = await pool(__filename, jobs, W), agg = tag => res.filter(r => r.tag === tag).reduce((t, r) => ({ g: t.g + r.games, w: t.w + r.w }), { g: 0, w: 0 });
    L.out('12_ladder.md', `## 12d. The difficulty ladder with drafted teams\n\nEach AI drafts for itself in a mixed eight-team draft, feeds its own ${LEGS} turkey legs and coaches its own team.\n\n` +
      L.table(['Match-up', 'Games', 'First side wins'], ['hard>medium', 'medium>easy', 'hard>easy'].map(t => { const a = agg(t); return [t.replace('>', ' v '), a.g, pc(a.w / a.g)]; })) + '\n');
  }
})();
