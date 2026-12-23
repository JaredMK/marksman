// Sim fingerprint. Must print `12800 plays 27f0a385a0e1364e8f3011813e7eadbd9c37af73` unless balance is changed on purpose.
// Run from the repo root: node analysis/fingerprint.js
const dir = process.argv[2] || __dirname + '/..', L = require(dir + '/analysis/lib.js'), { A, B } = L, crypto = require('crypto'), h = crypto.createHash('sha1'); let n = 0;
for (const oF of B.OFF_FORMS) for (const dF of B.DEF_FORMS) { const of = L.offForm(oF.name), df = L.defForm(dF.name);
  A.OFF_PLAYS.forEach((pl, oi) => { const op = A.offPlan(oi, of, df.pts, L.LOS, L.ON); if (!op) return;
    A.DEF_PLAYS.forEach((dl, di) => { const r = L.run(op, A.defPlan(di, df, of.pts, L.LOS, L.DN), 1, L.LOS, false); h.update(JSON.stringify([r.result, r.events.map(e => [e.type, Math.round(e.t * 1000)]), r.frames.length])); n++; }); }); }
console.log(n, 'plays', h.digest('hex'));
