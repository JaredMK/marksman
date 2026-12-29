// Directing the game for the teaser: a Turkey Bowl with a known seed, a staged down, and a look at how a plan would play out.
const { Take, H, FPS } = require('./take.js');
const STORE = { turkeybowl: JSON.stringify({ tutDone: true, played: true, seenWish: true, seenSwap: true, seenReads: true, seenThrow: true, music: false, sound: true, unlocked: 3, tourUnlocked: 3, level: 'hard', autoNext: true, slowmo: false, ver: 4, trophies: {} }) };

async function start(dir, { width = 443, height = 960, dsf = 2, shoot = true, seed = 7, maxSec = 150, store = STORE, insets = null } = {}) {
  const h = await H.open({ width, height, dsf, clock: true, audio: true, maxSec, storage: store, seed, insets });
  const T = new Take(h, dir, { shoot }); await T.init();
  await h.page.evaluate(() => {      // hidden inputs: the game's own "set the down" tool reads them
    for (const id of ['dvS0', 'dvS1', 'dvClk', 'dvDn', 'dvLos', 'dvOff']) { const i = document.createElement('input'); i.id = id; i.type = 'hidden'; document.body.appendChild(i); } });
  await h.page.evaluate(() => { window.__aiSeed = null; for (const k of ['planOffense', 'planDefense', 'pickAudible']) { const o = BB.AI[k]; BB.AI[k] = function () { if (window.__aiSeed != null) window.__reseed(window.__aiSeed * 7 + k.length); return o.apply(this, arguments); }; } });
  return T;
}
const aiSeed = (T, k) => T.page.evaluate(k => { window.__aiSeed = k; }, k);
const SIZES = { as: { width: 443, height: 960, dsf: 2 }, rl: { width: 432, height: 768, dsf: 2.5 } };
// the Turkey Bowl with seed S: draft `picks` (a wish list, first one still in the room wins), off camera unless film is given
async function draftTo(T, S, wish, level = 'hard') {
  const p = T.page;
  await H.fire(p, 'tour'); await T.skip(200); await H.fire(p, 'tLevel', level); await T.skip(100);
  await p.evaluate(S => { window.__rnd = Math.random; Math.random = () => (S + 0.5) / 2 ** 31; }, S);
  await H.fire(p, 'tStart'); await p.evaluate(() => { Math.random = window.__rnd; });
  const seed = await p.evaluate(() => BB.ui.tour.seed); if (seed !== S) throw new Error('tournament seed is ' + seed);
  return seed;
}
async function draftAll(T, wish) {      // off camera: every pick, yours from the wish list
  const p = T.page; await H.fire(p, 'tRevX'); await T.skip(300);
  for (let g = 0; g < 400; g++) {
    const st = await p.evaluate(() => { const t = BB.ui.tour, on = BB.TOUR.onClock(t); return { on, human: on >= 0 && t.teams[on].human, pool: BB.TOUR.pool(t), pick: t.pick }; });
    if (st.on < 0) break;
    if (st.human) { const id = wish.find(w => st.pool.includes(w)); if (!id) throw new Error('nobody on the wish list is in the room: ' + st.pool); await H.fire(p, 'tPick', id); await T.skip(100); }
    else { await H.fire(p, 'tSkipPicks'); await T.skip(200); }
  }
  await T.skip(1500); await p.evaluate(() => { BB.ui.card = null; }); await H.fire(p, 'warnX'); await T.skip(200);
  return p.evaluate(() => { const t = BB.ui.tour, me = BB.TOUR.human(t); return { me, ids: t.teams[me].ids, lineup: BB.TOUR.lineup(t.teams[me]) }; });
}
async function toFinal(T) {            // the game's own skip-ahead: you win the first two rounds 3-0, the rest is played out
  const p = T.page; await H.fire(p, 'devJump', 2); await T.skip(300);
  return p.evaluate(() => { const t = BB.ui.tour, me = BB.TOUR.human(t), fin = BB.TOUR.matches(t, 2)[0], opp = fin[0] === me ? fin[1] : fin[0]; return { round: t.round, opp: t.teams[opp].short, oppIds: BB.TOUR.lineup(t.teams[opp]), legs: t.teams[me].legs, mine: BB.TOUR.lineup(t.teams[me]) }; });
}
async function kickoff(T) {            // bracket > pick quarterback > kick off > the wishbone, all off camera
  const p = T.page; await H.fire(p, 'tPlay'); await T.skip(200); await H.fire(p, 'tKick'); await T.skip(300); await H.fire(p, 'wishSkip'); await T.skip(500);
  await T.skipUntil(() => /^(form|plan)/.test(BB.ui.phase), 20000);
}
// set the down: score, clock (seconds left), down, ball on, who has it (0 = you), and which lineups get dealt
async function stage(T, { score = [0, 0], clock = 600, down = 1, los = 15, offense = 0, deal = 1 }) {
  const p = T.page;
  await p.evaluate(([score, clock, down, los, offense, deal]) => { const set = (id, v) => { document.getElementById(id).value = v; }; set('dvS0', score[0]); set('dvS1', score[1]); set('dvClk', clock); set('dvDn', down); set('dvLos', los); set('dvOff', offense); BB.game.deal = deal; BB.game.say = []; BB.ui.walkPend = null; BB.ui.say = null; }, [score, clock, down, los, offense, deal]);
  await H.fire(p, 'devSet'); await T.skip(200);
  return p.evaluate(() => ({ ph: BB.ui.phase, off: BB.ui.offForms.map(f => f.name + (f.mirror ? '*' : '')), def: BB.ui.defForms.map(f => f.name + (f.mirror ? '*' : '')), los: BB.ui.los, down: BB.game.down, clock: BB.game.clock }));
}
// what would this pair of plans do? (the same sim the game runs at the snap)
const evalPlay = (p, off, def) => p.evaluate(([off, def]) => {
  const g = BB.game, run = BB.runPlay(off || BB.ui.offPlan, def || BB.ui.defPlan, BB.ui.los, { offTeam: BB.teamPlayers(g.teams[g.offense], 'off'), defTeam: BB.teamPlayers(g.teams[1 - g.offense], 'def') });
  return { r: run.result, dur: run.dur, ev: run.events.map(e => ({ t: +e.t.toFixed(2), type: e.type, to: e.to, by: e.by, sep: e.sep != null ? +e.sep.toFixed(1) : undefined, x: e.x != null ? +e.x.toFixed(1) : undefined, y: e.y != null ? +e.y.toFixed(1) : undefined })) };
}, [off, def]);
module.exports = { start, draftTo, draftAll, toFinal, kickoff, stage, evalPlay, aiSeed, SIZES, STORE, Take, H, FPS };
