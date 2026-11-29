// Headless balance check: node tools/balance.js [playsPerCell]
// Loads the sim straight out of index.html (the UI half is skipped when there's no document).
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1])();
let OFF_FORMS_FOR; const B = globalThis.BB, C = B.CONFIG, N = +process.argv[2] || 400;
const rng = B.rngMake(7), R = (a, b) => a + rng() * (b - a), pick = a => a[Math.floor(rng() * a.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const route = (p, name, los, flip) => B.presetRoute(name, p, los, flip);
const PRESETS = ['go', 'slant', 'out', 'post', 'curl', 'flat'];

// ---- scripted offenses: (plan, los, defForm) → mutate plan
const OFF = {
  quickSlant(p, los) { const P = p.players; P[1].assign = route(P[1], 'slant', los); P[2].assign = route(P[2], 'slant', los); P[3].assign = route(P[3], 'flat', los); pass(p, 1, 0.8); },
  curlFlat(p, los)   { const P = p.players; P[1].assign = route(P[1], 'curl', los); P[2].assign = route(P[2], 'out', los); P[3].assign = route(P[3], 'flat', los); pass(p, 1); },
  deepShot(p, los)   { const P = p.players; P[1].assign = route(P[1], 'go', los); P[2].assign = route(P[2], 'post', los); P[3].assign = { type: 'block', target: null }; pass(p, 1, 2.0); },
  deepMaxProtect(p, los) { const P = p.players; P[1].assign = route(P[1], 'post', los); P[2].assign = { type: 'block', target: null }; P[3].assign = { type: 'block', target: null }; pass(p, 1, 2.2); },
  sweep(p, los, d)   { runPlay(p, los, d, rng() < 0.5 ? -7 : 7, 5); },
  dive(p, los, d)    { runPlay(p, los, d, 1, 7); },
  drawDecoys(p, los, d) { runPlay(p, los, d, 1, 7, true); },
  qbDive(p, los)     { const P = p.players; P[0].assign = route(P[0], 'dive', los); for (let i = 1; i < 4; i++) P[i].assign = { type: 'block', target: null }; p.playType = 'keep'; },
  qbSweepDecoys(p, los) { const P = p.players; P[0].assign = route(P[0], rng() < 0.5 ? 'sweepL' : 'sweepR', los); P[1].assign = route(P[1], 'go', los); P[2].assign = route(P[2], 'go', los); P[3].assign = { type: 'block', target: null }; p.playType = 'keep'; },
  random(p, los)     { const P = p.players; for (let i = 1; i < 4; i++) P[i].assign = rng() < 0.2 ? { type: 'block', target: null } : route(P[i], pick(PRESETS), los, rng() < 0.5);
    const rt = [1, 2, 3].filter(i => P[i].assign.type === 'route'), k = rng();
    if (k < 0.2 || !rt.length) { P[0].assign = route(P[0], pick(['dive', 'sweepL', 'sweepR']), los); p.playType = 'keep'; }
    else if (k < 0.35) { p.playType = 'handoff'; p.ballTo = pick(rt); }
    else pass(p, pick(rt), R(0.5, 2.6)); },
};
// handoff to the back nearest the QB through a hole at (qb.x+dx, los+2); the others block the defenders nearest the hole (or run decoy routes)
function runPlay(p, los, d, dx, depth, decoys) {
  const P = p.players, r = nearestTo(P, P[0]), W = C.field.width, hx = Math.min(W - 1.5, Math.max(1.5, P[0].x + dx)), hole = { x: hx, y: los + 2 };
  const order = d.players.map((q, i) => i).sort((a, b) => dist(d.players[a], hole) - dist(d.players[b], hole));
  let k = 0;
  P.forEach((q, i) => { if (i && i !== r) q.assign = decoys && k++ ? route(q, 'go', los) : { type: 'block', target: order[decoys ? 0 : k++] }; });
  P[r].assign = { type: 'route', preset: 'custom', smooth: true, pts: [{ x: (P[r].x + hx) / 2, y: P[0].y + 0.5 }, { x: hx, y: los + depth }] };
  p.playType = 'handoff'; p.ballTo = r;
}
OFF_FORMS_FOR = { sweep: ['Backfield', 'Twin backs'], dive: ['Backfield', 'Twin backs'], deepMaxProtect: ['Backfield', 'Twin backs', 'Wall'], drawDecoys: ['Backfield', 'Twin backs'], qbDive: ['Wall', 'Twin backs', 'Bunch'] };
function nearestTo(P, q) { let b = 1, bd = 1e9; for (let i = 1; i < 4; i++) { const d = dist(P[i], q); if (d < bd) { bd = d; b = i; } } return b; }
function pass(p, to, t) { p.playType = 'pass'; p.ballTo = to; p.throwTime = t ?? B.autoThrowTime(p); }

// ---- scripted defenses: (plan, offPlan, los)
const man = (D, O, taken) => { let b = -1, bd = 1e9; O.forEach((o, i) => { if (!i || taken.has(i)) return; const d = dist(o, D); if (d < bd) { bd = d; b = i; } }); if (b < 0) return null; taken.add(b); return { type: 'man', target: b }; };
const byDepth = d => d.players.map((p, i) => i).sort((a, b) => d.players[a].y - d.players[b].y);
const DEF = {
  manFree(d, o, los)   { const t = new Set(), ord = byDepth(d); ord.slice(0, 3).forEach(i => d.players[i].assign = man(d.players[i], o.players, t)); const s = d.players[ord[3]]; s.assign = { type: 'zone', x: C.field.width / 2, y: los + 13, r: 8 }; },
  manBlitz(d, o, los)  { const t = new Set(), ord = byDepth(d); d.players[ord[0]].assign = { type: 'blitz', pts: [] }; ord.slice(1).forEach(i => d.players[i].assign = man(d.players[i], o.players, t)); },
  zone4(d, o, los)     { d.players.forEach(p => p.assign = { type: 'zone', x: p.x, y: Math.max(p.y, los + 4), r: 5.5 }); },
  zoneBlitz(d, o, los) { const ord = byDepth(d), W = C.field.width; d.players[ord[0]].assign = { type: 'blitz', pts: [] }; [[W * 0.25, los + 6, 6], [W * 0.75, los + 6, 6], [W * 0.5, los + 15, 8]].forEach(([x, y, r], k) => d.players[ord[k + 1]].assign = { type: 'zone', x, y, r }); },
  cover2(d, o, los)    { const ord = byDepth(d), W = C.field.width; [[W * 0.27, los + 5, 5.5], [W * 0.73, los + 5, 5.5], [W * 0.27, los + 14, 7], [W * 0.73, los + 14, 7]].forEach(([x, y, r], k) => { const sorted = k < 2 ? ord.slice(0, 2) : ord.slice(2); const two = sorted.sort((a, b) => d.players[a].x - d.players[b].x); d.players[two[k % 2]].assign = { type: 'zone', x, y, r }; }); },
  blitz2(d, o, los)    { const t = new Set(), ord = byDepth(d); ord.slice(0, 2).forEach(i => d.players[i].assign = { type: 'blitz', pts: [] }); ord.slice(2).forEach(i => d.players[i].assign = man(d.players[i], o.players, t)); },
  allBlitz(d)          { d.players.forEach(p => p.assign = { type: 'blitz', pts: [] }); },
  random(d, o, los)    { const t = new Set(); d.players.forEach(p => { const k = rng(); p.assign = k < 0.4 ? (man(p, o.players, t) || { type: 'blitz', pts: [] }) : k < 0.8 ? { type: 'zone', x: p.x + R(-3, 3), y: p.y + R(-2, 4), r: R(3.5, 7) } : { type: 'blitz', pts: [] }; }); },
};

const bad = {};
// defenses line up in formations that suit the call, the way a person would
const DEF_FORMS_FOR = { manFree: ['Press', 'Diamond', 'Box'], manBlitz: ['Press', 'Diamond', 'Blitz look'], zoneBlitz: ['Diamond', 'Deep shell', 'Press'],
  cover2: ['Box', 'Umbrella', 'Deep shell'], blitz2: ['Blitz look', 'Press', 'Box'], allBlitz: ['Blitz look', 'Press'] };
const formOf = (list, want, los) => { const wn = want && pick(want); return want ? B.placeForm(list.find(f => f.name === wn), los, rng() < 0.5) : B.genForms(list, los, rng)[0]; };
// "reads" offense: looks at the revealed defensive formation and the distance to go, like a player who is paying attention
function readsO({ los, df, toGo }) {
  const near = df.pts.filter(p => p.y <= los + 3).length, deep = df.pts.filter(p => p.y >= los + 9).length;
  if (toGo <= 3) return pick(['qbDive', 'qbDive', 'quickSlant']);
  if (near >= 3) return pick(['quickSlant', 'quickSlant', 'deepMaxProtect']);
  if (near >= 2) return pick(['quickSlant', 'quickSlant', 'deepMaxProtect', 'sweep']);
  if (deep >= 2) return pick(['qbDive', 'quickSlant', 'curlFlat', 'dive', 'deepMaxProtect']);
  return pick(['quickSlant', 'curlFlat', 'deepShot', 'qbDive', 'deepMaxProtect']);
}
function onePlay(offName, defName, los, seed, ctx = {}) {
  const df = formOf(B.DEF_FORMS, ctx.disguise ? null : DEF_FORMS_FOR[defName], los);
  if (typeof offName === 'function') offName = offName(Object.assign({ los, df, toGo: B.lineToGain(los) - los }, ctx));
  const of = formOf(B.OFF_FORMS, OFF_FORMS_FOR[offName], los);
  const op = B.makeOffPlan(of), dp = B.makeDefPlan(df);
  let op2 = op;
  for (let tries = 0; tries < 12; tries++) {       // the UI refuses plans that can't work as drawn, so re-roll those
    op2 = JSON.parse(JSON.stringify(op)); OFF[offName](op2, los, dp);
    if (!B.offMissing(op2, B.runPlay(op2, null, los, { preview: 'off' })).length) break;
    if (tries === 11) bad[offName] = (bad[offName] || 0) + 1;
  }
  DEF[defName](dp, op2, los);
  const run = B.runPlay(op2, dp, los, { seed }); B.analyze(run);
  return run;
}
function cell(offName, defName) {
  const st = { n: 0, gain: 0, td: 0, int: 0, sack: 0, inc: 0, comp: 0, att: 0, dur: 0 };
  for (let k = 0; k < N; k++) {
    const los = 20 + Math.floor(rng() * 4) * 8, run = onePlay(offName, defName, los, 1000 + k), r = run.result;
    st.n++; st.dur += run.dur;
    if (run.events.some(e => e.type === 'throw')) { st.att++; if (run.events.some(e => e.type === 'catch')) st.comp++; }
    if (r.type === 'td') { st.td++; st.gain += 60 - los; } else if (r.type === 'int') st.int++; else if (r.type === 'incomplete') st.inc++;
    else { st.gain += Math.max(r.y, C.field.minLos) - los; if (r.type === 'sack') st.sack++; }
  }
  return st;
}
// a possession: 4 downs from the 20; strategies are mixes (arrays of names picked at random each down)
function drives(offMix, defMix, n, disguise) {
  let td = 0, plays = 0, ints = 0;
  for (let k = 0; k < n; k++) {
    let los = C.field.startYard, down = 1;
    while (down <= C.rules.downs) {
      plays++;
      const r = onePlay(typeof offMix === 'function' ? offMix : pick(offMix), pick(defMix), los, 5000 + k * 7 + plays, { down, disguise }).result;
      if (r.type === 'td') { td++; break; }
      if (r.type === 'int') { ints++; break; }
      down++;
      if (r.type !== 'incomplete') { const nl = Math.min(59, Math.max(C.field.minLos, Math.round(r.y))), fd = C.rules.firstDownAt; if (fd && los < fd && nl >= fd) down = 1; los = nl; }
    }
  }
  return { tdRate: td / n, intRate: ints / n, plays: plays / n };
}
const offs = Object.keys(OFF), defs = Object.keys(DEF), pad = (s, n) => String(s).padEnd(n);
console.log(`avg yards per play (TD%)  — ${N} plays per cell\n` + pad('', 16) + defs.map(d => pad(d, 12)).join(''));
const detail = [];
for (const o of offs) {
  let line = pad(o, 16), tot = { gain: 0, n: 0 };
  for (const d of defs) { const s = cell(o, d); line += pad(`${(s.gain / s.n).toFixed(1)} (${Math.round(100 * s.td / s.n)}%)`, 12); detail.push([o, d, s]); }
  console.log(line);
}
console.log('\ncomp% / int% / sack% / avg secs');
for (const o of offs) { let line = pad(o, 16); for (const d of defs) { const s = detail.find(x => x[0] === o && x[1] === d)[2]; line += pad(`${s.att ? Math.round(100 * s.comp / s.att) : '-'}/${Math.round(100 * s.int / s.n)}/${Math.round(100 * s.sack / s.n)}/${(s.dur / s.n).toFixed(1)}`, 12); } console.log(line); }
const smartO = offs.filter(o => o !== 'random'), smartD = defs.filter(d => !['random', 'allBlitz', 'zone4'].includes(d));
const show = (label, r) => console.log(pad(label, 40), `TD/possession ${(100 * r.tdRate).toFixed(0)}%  INT ${(100 * r.intRate).toFixed(0)}%  plays ${r.plays.toFixed(1)}`);
console.log(`\npossessions (from the 20, first-down line at ${C.rules.firstDownAt})`);
show('reads O vs designed D mix', drives(readsO, smartD, N));
show('reads O vs disguised D (random forms)', drives(readsO, smartD, N, true));
show('uniform scripted O vs designed D', drives(smartO, smartD, N));
show('random O vs designed D mix', drives(['random'], smartD, N));
show('reads O vs random D', drives(readsO, ['random'], N));
show('random O vs random D', drives(['random'], ['random'], N));
console.log('invalid plans (would be blocked by the UI):', JSON.stringify(bad));
