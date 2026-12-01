// Trains the computer opponent by self-play and writes the result into play/index.html.
//
//   node train.js                 train, embed the policy, then print win rates
//   node train.js --eval          only print win rates for the embedded policy
//   options: --gens 14  --plays 7000 (per worker per generation)  --games 150 (per matchup)  --workers 4  --no-eval
//
// Method (deliberately simple): both sides call plays from the playbook in play/index.html. For every
// (distance-to-go, early/late down, offensive formation, defensive formation) we keep, per play, the
// average of "did this drive end in a touchdown?" after calling it. Calls are chosen mostly in
// proportion to how well they have done so far, with some random exploration. Older generations are
// faded out so each side keeps adjusting to what the other side now calls. Rare situations fall back
// on the play's average for the formation pair, then on its overall average.
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const fs = require('fs'), path = require('path'), os = require('os');
const FILE = path.join(__dirname, 'play', 'index.html');
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i < 0 ? def : +process.argv[i + 1]; };
function load() {
  const html = fs.readFileSync(FILE, 'utf8');
  new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1])();
  return globalThis.BB;
}

/* ---------------- self-play (runs inside a worker) ---------------- */
function trainBatch(B, w) {
  const A = B.AI, C = B.CONFIG, rng = B.rngMake(w.seed), NO = A.OFF_PLAYS.length, ND = A.DEF_PLAYS.length;
  A.setPolicy(w.policy);
  const S = { off: {}, offC: {}, offAll: new Array(2 * NO).fill(0), def: {}, defC: {}, defAll: new Array(2 * ND).fill(0), formOff: {}, formDef: {}, timing: {}, V: {} };
  const add = (tab, key, n, i, v) => { const a = tab[key] || (tab[key] = new Array(2 * n).fill(0)); a[i]++; a[n + i] += v; };
  const addForm = (tab, sit, name, v) => { const t = tab[sit] || (tab[sit] = {}), a = t[name] || (t[name] = [0, 0]); a[0]++; a[1] += v; };
  const explore = (q, sign, ok) => {            // mostly proportional to past results, sometimes anything
    const idx = q.map((_, i) => i).filter(i => !ok || ok(i));
    if (rng() < w.eps) return idx[Math.floor(rng() * idx.length)];
    return idx[A.draw(A.softmax(idx.map(i => q[i] / 100), w.temp, sign), rng)];
  };
  const teams = [B.teamPlayers('pie'), B.teamPlayers('gravy')];
  let n = 0;
  while (n < w.plays) {
    let los = C.field.startYard, down = 1, outcome = 0;
    const steps = [], o = rng() < 0.5 ? 0 : 1;
    for (;;) {
      const sit = A.sitKey(los, down), vk = A.vKey(los, down);
      const oF = B.genForms(B.OFF_FORMS, los, rng), dF = B.genForms(B.DEF_FORMS, los, rng);
      const of = oF[explore(oF.map(f => A.qForm('off', sit, f.name)), 1)], df = dF[explore(dF.map(f => A.qForm('def', sit, f.name)), -1)];
      const press = A.pressLook(df.pts, los), tried = new Set();
      let oi, ti, op = null;
      while (!op) {                               // some plays can't be run from some formations
        oi = explore(A.qOff(sit, of.name, df.name), 1, i => !tried.has(i)); tried.add(oi);
        ti = A.OFF_PLAYS[oi].pass ? (rng() < w.eps ? Math.floor(rng() * 3) : A.argmax(A.qTime(A.OFF_PLAYS[oi].id, press))) : -1;
        op = A.offPlan(oi, of, df.pts, los, undefined, ti < 0 ? 1 : ti);
      }
      const di = explore(A.qDef(sit, of.name, df.name), -1), dp = A.defPlan(di, df, of.pts, los);
      const r = B.runPlay(op, dp, los, { seed: (rng() * 2 ** 31) | 0, lite: true, offTeam: teams[o], defTeam: teams[1 - o] }).result;
      const a = B.advance(los, down, r);
      steps.push({ sit, vk, fk: sit + '|' + of.name + '|' + df.name, ck: of.name + '|' + df.name, of: of.name, df: df.name, oi, ti, tk: A.OFF_PLAYS[oi].id + '|' + press, di,
                   end: a.over ? (a.td ? 1 : 0) : null, next: a.over ? null : [a.los, a.down] });
      n++;
      if (a.over) { outcome = a.td ? 1 : 0; break; }
      los = a.los; down = a.down;
    }
    for (const s of steps) {
      // what the call was worth: the drive's result if it ended here, else the going rate for where it left the ball
      const v = s.end != null ? s.end : w.bootstrap ? A.V(s.next[0], s.next[1]) : outcome;
      add(S.off, s.fk, NO, s.oi, v); add(S.offC, s.ck, NO, s.oi, v); S.offAll[s.oi]++; S.offAll[NO + s.oi] += v;
      add(S.def, s.fk, ND, s.di, v); add(S.defC, s.ck, ND, s.di, v); S.defAll[s.di]++; S.defAll[ND + s.di] += v;
      addForm(S.formOff, s.sit, s.of, v); addForm(S.formDef, s.sit, s.df, v);
      if (s.ti >= 0) add(S.timing, s.tk, 3, s.ti, v);
      add(S.V, s.vk, 1, 0, outcome);
    }
  }
  return S;
}

/* ---------------- matches (runs inside a worker) ---------------- */
function playGame(B, levels, rng, first) {
  const A = B.AI, g = B.game;
  B.newGame({ offense: first });
  const mem = [A.newMemory(), A.newMemory()];
  let downs = 0;
  while (g.winner == null && downs < 600) {
    const o = g.offense, d = 1 - o, los = g.los, down = g.down;
    const oF = B.genForms(B.OFF_FORMS, los, rng), dF = B.genForms(B.DEF_FORMS, los, rng);
    const of = oF[A.pickFormation('off', levels[o], los, down, oF, rng)], df = dF[A.pickFormation('def', levels[d], los, down, dF, rng)];
    const base = { los, down, rng, offTeam: B.teamPlayers(g.teams[o]), defTeam: B.teamPlayers(g.teams[d]) };
    const dp = A.planDefense(Object.assign({ level: levels[d], form: df, offForm: of, mem: mem[d] }, base));
    const op = A.planOffense(Object.assign({ level: levels[o], form: of, defForm: df, mem: mem[o] }, base));
    const run = B.runPlay(op, dp, los, { seed: (rng() * 2 ** 31) | 0, lite: true, offTeam: base.offTeam, defTeam: base.defTeam });
    A.observe(mem[d], 'off', A.classifyOff(op, run, los)); A.observe(mem[o], 'def', A.classifyDef(dp, los));
    B.applyResult(run.result); downs++;
  }
  return { winner: g.winner, downs };
}
function evalBatch(B, w) {
  const rng = B.rngMake(w.seed); let a = 0, downs = 0;
  for (let k = 0; k < w.games; k++) {             // alternate who gets the ball first
    const r = playGame(B, [w.a, w.b], rng, (k + w.offset) % 2);
    if (r.winner === 0) a++; downs += r.downs;
  }
  return { a, games: w.games, downs };
}

/* ---------------- main thread ---------------- */
const runWorker = data => new Promise((res, rej) => { const w = new Worker(__filename, { workerData: data }); w.once('message', res); w.once('error', rej); });
function mergeArr(into, from, decay) { for (let i = 0; i < into.length; i++) into[i] = into[i] * decay + (from ? from[i] : 0); }
function merge(T, batches, decay) {
  for (const tab of ['off', 'offC', 'def', 'defC', 'timing', 'V']) {
    for (const k in T[tab]) mergeArr(T[tab][k], null, decay);
    for (const S of batches) for (const k in S[tab]) { if (!T[tab][k]) T[tab][k] = new Array(S[tab][k].length).fill(0); for (let i = 0; i < S[tab][k].length; i++) T[tab][k][i] += S[tab][k][i]; }
  }
  for (const tab of ['offAll', 'defAll']) { mergeArr(T[tab], null, decay); for (const S of batches) for (let i = 0; i < S[tab].length; i++) T[tab][i] += S[tab][i]; }
  for (const tab of ['formOff', 'formDef']) {
    for (const s in T[tab]) for (const f in T[tab][s]) mergeArr(T[tab][s][f], null, decay);
    for (const S of batches) for (const s in S[tab]) for (const f in S[tab][s]) { const t = T[tab][s] || (T[tab][s] = {}), a = t[f] || (t[f] = [0, 0]); a[0] += S[tab][s][f][0]; a[1] += S[tab][s][f][1]; }
  }
}
// turn counts into the 0-100 table the game reads; thin cells lean on broader averages
function exportPolicy(T, NO, ND, plays) {
  const base = T.V ? (() => { let n = 0, s = 0; for (const k in T.V) { n += T.V[k][0]; s += T.V[k][1]; } return n ? s / n : 0.3; })() : 0.3;
  const pct = v => Math.round(100 * v);
  const side = (fine, coarse, all, N) => {
    const allM = Array.from({ length: N }, (_, i) => (all[N + i] + 10 * base) / (all[i] + 10));
    const cM = {}, out = { fine: {}, coarse: {}, all: allM.map(pct) };
    for (const k in coarse) { cM[k] = allM.map((m, i) => (coarse[k][N + i] + 40 * m) / (coarse[k][i] + 40)); out.coarse[k] = cM[k].map(pct); }
    for (const k in fine) { const c = cM[k.slice(k.indexOf('|') + 1)] || allM; out.fine[k] = c.map((m, i) => pct((fine[k][N + i] + 20 * m) / (fine[k][i] + 20))); }
    return out;
  };
  const o = side(T.off, T.offC, T.offAll, NO), d = side(T.def, T.defC, T.defAll, ND);
  const forms = tab => { const out = {}; for (const s in tab) { out[s] = {}; for (const f in tab[s]) out[s][f] = pct((tab[s][f][1] + 30 * base) / (tab[s][f][0] + 30)); } return out; };
  const timing = {}; for (const k in T.timing) timing[k] = [0, 1, 2].map(i => pct((T.timing[k][3 + i] + 30 * base) / (T.timing[k][i] + 30)));
  const V = {}; for (const k in T.V) V[k] = pct((T.V[k][1] + 10 * base) / (T.V[k][0] + 10));
  return { v: 1, plays, off: o.fine, offC: o.coarse, offAll: o.all, def: d.fine, defC: d.coarse, defAll: d.all, formOff: forms(T.formOff), formDef: forms(T.formDef), timing, V };
}
async function main() {
  const B = load(), A = B.AI, NO = A.OFF_PLAYS.length, ND = A.DEF_PLAYS.length;
  const workers = arg('workers', Math.min(4, os.cpus().length)), games = arg('games', 150);
  let policy = null;
  if (!process.argv.includes('--eval')) {
    const gens = arg('gens', 14), plays = arg('plays', 7000), t0 = Date.now();
    const T = { off: {}, offC: {}, offAll: new Array(2 * NO).fill(0), def: {}, defC: {}, defAll: new Array(2 * ND).fill(0), formOff: {}, formDef: {}, timing: {}, V: {} };
    let total = 0;
    for (let g = 0; g < gens; g++) {
      const eps = 0.5 - 0.4 * g / Math.max(1, gens - 1);
      const batches = await Promise.all(Array.from({ length: workers }, (_, k) => runWorker({ kind: 'train', policy, plays, seed: 1000 + g * 97 + k * 13, eps, temp: 0.08, bootstrap: g > 0 })));
      merge(T, batches, 0.8); total += plays * workers;
      policy = exportPolicy(T, NO, ND, total);
      const top = (q, plays, sign) => q.map((v, i) => [v, plays[i].id]).sort((a, b) => sign * (b[0] - a[0])).slice(0, 3).map(x => x[1] + ' ' + x[0]).join(', ');
      console.log(`gen ${g + 1}/${gens}  explore ${eps.toFixed(2)}  drive TD rate ${policy.V[A.vKey(B.CONFIG.field.startYard, 1)]}%  best offense: ${top(policy.offAll, A.OFF_PLAYS, 1)}  best defense: ${top(policy.defAll, A.DEF_PLAYS, -1)}`);
    }
    const html = fs.readFileSync(FILE, 'utf8'), json = JSON.stringify(policy);
    fs.writeFileSync(FILE, html.replace(/\/\*POLICY_START\*\/[\s\S]*?\/\*POLICY_END\*\//, () => '/*POLICY_START*/' + json + '/*POLICY_END*/'));
    console.log(`trained on ${total} plays in ${((Date.now() - t0) / 1000).toFixed(0)}s; wrote ${(json.length / 1024).toFixed(1)} KB policy into play/index.html`);
    if (process.argv.includes('--no-eval')) return;
  } else {
    const m = fs.readFileSync(FILE, 'utf8').match(/\/\*POLICY_START\*\/([\s\S]*?)\/\*POLICY_END\*\//);
    policy = JSON.parse(m[1]);
    if (!policy) console.log('note: no trained policy embedded; Medium and Hard are running on their search alone');
  }
  console.log(`\nwin rates over ${games} games per matchup (first to ${B.CONFIG.rules.tdsToWin} TDs, first possession alternates)`);
  const pairs = [['easy', 'random'], ['medium', 'random'], ['hard', 'random'], ['medium', 'easy'], ['hard', 'easy'], ['hard', 'medium']];
  for (const [a, b] of pairs) {
    const per = Math.ceil(games / workers), t0 = Date.now();
    const res = await Promise.all(Array.from({ length: workers }, (_, k) => runWorker({ kind: 'eval', a, b, games: per, seed: 77 + k * 31, offset: k })));
    const w = res.reduce((s, r) => s + r.a, 0), n = res.reduce((s, r) => s + r.games, 0), d = res.reduce((s, r) => s + r.downs, 0);
    console.log(`  ${a.padEnd(6)} beats ${b.padEnd(6)} ${(100 * w / n).toFixed(0).padStart(3)}%   (${w}/${n}, ${(d / n).toFixed(0)} downs per game, ${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
}

if (!isMainThread) {
  const B = load();
  parentPort.postMessage(workerData.kind === 'train' ? trainBatch(B, workerData) : evalBatch(B, workerData));
} else main().catch(e => { console.error(e); process.exit(1); });
