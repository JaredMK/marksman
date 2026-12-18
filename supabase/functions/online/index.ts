// Turkey Bowl '94, play by turns: deals each down's formations, takes the two plans, runs the play with the game's own sim, sends pushes.
// Design: analysis/ONLINE.md. Deployed with verify_jwt off: the caller's token is checked here (actions "flush" and "expire" need none: they only do what is already due).
// deno-lint-ignore-file no-explicit-any
const API = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const SITE = 'https://jaredmk.github.io/marksman/';
// The sim is pinned to one commit of play/index.html, so a balance change on main reaches the server only when this is bumped.
// To ship a balance change: merge it, then set the function secret SIM_REF to the new commit (or change the default here and redeploy).
const SIM_REF = Deno.env.get('SIM_REF') || '25d9a5d62b840f18e2e14adeb7f3de841f26fdf2';      // goal-line and drive rules, fingerprint fbb8f4c
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
const json = (o: any, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function rpc(fn: string, args: any) {
  const r = await fetch(`${API}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H, body: JSON.stringify(args) }), t = await r.text();
  if (!r.ok) throw new Error(`${fn}: ${t}`);
  return t ? JSON.parse(t) : null;
}
async function row(table: string, q: string) {
  const r = await fetch(`${API}/rest/v1/${table}?${q}`, { headers: H });
  if (!r.ok) throw new Error(`${table}: ${await r.text()}`);
  return (await r.json())[0] || null;
}
async function who(req: Request): Promise<string | null> {
  const a = req.headers.get('Authorization') || '';
  if (!a.startsWith('Bearer ')) return null;
  const r = await fetch(`${API}/auth/v1/user`, { headers: { apikey: KEY, Authorization: a } });
  return r.ok ? (await r.json()).id || null : null;
}

/* ---------- the sim: the game's own code at the pinned commit, cut above its UI section (so there is one copy of the rules) ---------- */
let BB: any = null;
let loading: Promise<void> | null = null;
async function loadSim() {
  const response = await fetch(`https://raw.githubusercontent.com/JaredMK/marksman/${SIM_REF}/play/index.html`);
  if (!response.ok) throw new Error('Could not load the pinned sim');
  const html = await response.text();
  const src = html.slice(html.indexOf('<script>') + 8), cut = src.indexOf("(typeof window !== 'undefined' ? window : globalThis).BB = BB;");
  if (cut < 0) throw new Error('sim not found in the page');
  BB = new Function(src.slice(0, cut) + '\nreturn BB;')();
}
async function sim() {
  if (BB) return;
  if (!loading) loading = loadSim().finally(() => { loading = null; });
  await loading;
}
const TEAM = ['pie', 'gravy'];      // side 0 plays the PIE roster, side 1 GRAVY

/* ---------- a plan from a phone is never trusted: rebuilt from the dealt formation, every number checked ---------- */
const num = (v: any, lo: number, hi: number, d = lo) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
function clean(raw: any, form: any, names: string[], off: boolean) {
  const C = BB.CONFIG, W = C.field.width, top = C.field.length + C.field.endZone - 1;
  const plan = off ? BB.makeOffPlan(form, names) : BB.makeDefPlan(form, names), n = plan.players.length;
  const pts = (a: any) => (Array.isArray(a) ? a : []).slice(0, 24).map((p: any) => ({ x: num(p && p.x, 1, W - 1), y: num(p && p.y, -6, top) }));
  const idx = (v: any, d: number) => Number.isInteger(v) && v >= 0 && v < n ? v : d;
  (raw && Array.isArray(raw.players) ? raw.players : []).slice(0, n).forEach((q: any, i: number) => {
    const a = q && q.assign; if (!a || typeof a !== 'object') return;
    let o: any = null;
    if (off) {
      if (a.type === 'route') { o = { type: 'route', smooth: !!a.smooth, pts: pts(a.pts) }; if (typeof a.preset === 'string') o.preset = a.preset.slice(0, 12); if (a.flip) o.flip = true; if (!o.pts.length) o = null; }
      else if (a.type === 'block' && i > 0) o = a.target != null ? { type: 'block', target: idx(a.target, 0) } : { type: 'block', protect: idx(a.protect, 0) };
    } else if (a.type === 'man') o = { type: 'man', target: idx(a.target, 1) };
    else if (a.type === 'zone') o = { type: 'zone', x: num(a.x, 1, W - 1), y: num(a.y, -6, top), r: num(a.r, C.zone.min, C.zone.max, C.zone.def) };
    else if (a.type === 'blitz') o = { type: 'blitz', smooth: !!a.smooth, pts: pts(a.pts) };
    plan.players[i].assign = o;
  });
  if (off && raw) {
    plan.playType = ['pass', 'handoff', 'keep'].includes(raw.playType) ? raw.playType : 'pass';
    plan.ballTo = Number.isInteger(raw.ballTo) && raw.ballTo > 0 && raw.ballTo < n ? raw.ballTo : -1;
    plan.reads = [...new Set((Array.isArray(raw.reads) ? raw.reads : []).filter((i: any) => Number.isInteger(i) && i > 0 && i < n))];
    plan.hold = raw.hold == null ? null : num(raw.hold, C.qb.holdMin, C.qb.holdMax, C.qb.holdAuto);
    plan.after = raw.after === 'clock' ? 'clock' : 'yards';
  }
  return plan;
}

/* ---------- a down ---------- */
const game = (id: string) => row('games', `id=eq.${id}&select=*`);
async function deal(g: any) {       // this down's two formations, once
  if (!g || g.status !== 'active' || g.forms) return g;
  const los = g.state.los ?? g.rules.startYard ?? BB.CONFIG.field.startYard;
  await rpc('srv_deal', { p_game: g.id, p_turn: g.turn, p_forms: { off: BB.genForms(BB.OFF_FORMS, los)[0], def: BB.genForms(BB.DEF_FORMS, los)[0] }, p_los: los });
  return game(g.id);
}
function firstDownEarned(g: any) {
  return BB.driveRulesVersion >= 2 && g.rules.oncePerDrive && !!g.state.firstDownEarned;
}
function advance(g: any, result: any) {
  const driveDowns = g.rules.driveDowns ?? BB.CONFIG.rules.downs;
  const los = g.state.los ?? g.rules.startYard ?? BB.CONFIG.field.startYard;
  const next = BB.advance(los, g.state.down, result, { firstDownEarned: firstDownEarned(g), driveDowns });
  // The original pinned sim only accepts three arguments. Preserve its result,
  // applying the saved down limit without mutating shared config across games.
  if (!(BB.driveRulesVersion >= 2) && !next.td && !next.int) {
    next.over = next.downs = next.down > driveDowns;
  }
  return next;
}
// where a down leaves the game. a: what happened to the drive (BB.advance's shape); count: whether it used one of the offense's downs; miss: the side that missed the turn, if one did
function settle(g: any, a: any, count: boolean, miss: number | null) {
  const st = g.state, o = st.offense, R = g.rules, score = [...st.score], used = [...st.used], missed = [...(st.missed || [0, 0])];
  if (count) used[o]++; if (a.td) score[o]++;
  if (miss == null) missed[0] = missed[1] = 0; else { missed[miss]++; missed[1 - miss] = 0; }
  let next = a.over ? 1 - o : o, fresh = !!a.over, over = false, winner: number | null = null, reason: string | null = null;
  if (miss != null && missed[miss] >= 2) { over = true; winner = 1 - miss; reason = 'timeout'; }      // two missed turns in a row: they surrender
  else if (score[o] >= R.tds) { over = true; winner = o; reason = 'tds'; }
  else {
    if (used[next] >= R.downs) { next = 1 - next; fresh = true; }      // out of downs: the ball goes over
    if (used[next] >= R.downs) { over = true; reason = 'downs'; winner = score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1; }
  }
  const first = !fresh && !!(firstDownEarned(g) || a.first);
  const startYard = R.startYard ?? BB.CONFIG.field.startYard;
  return { after: { score, used, missed, both: 0, offense: next, firstDownEarned: first,
    down: fresh ? 1 : a.down, los: fresh ? startYard : a.los }, over, winner, reason };
}
async function resolve(g: any, by: string) {      // both plans are in: run the play, score it, move the game on
  const plans = await rpc('srv_plans', { p_game: g.id, p_turn: g.turn }); if (!plans[g.p0] || !plans[g.p1]) return;
  const st = g.state, o = st.offense, off = plans[o ? g.p1 : g.p0], def = plans[o ? g.p0 : g.p1];
  const r = BB.runPlay(off, def, st.los, {
    lite: true, legacyGoalLine: !g.rules.oncePerDrive,
    offTeam: BB.teamPlayers(TEAM[o], 'off'), defTeam: BB.teamPlayers(TEAM[1 - o], 'def')
  }).result;
  const s = settle(g, advance(g, r), true, null);
  await rpc('srv_resolve', { p_game: g.id, p_turn: g.turn, p_play: { off, def, los: st.los, down: st.down, offense: o, firstDownEarned: firstDownEarned(g), result: r, after: s.after }, p_after: s.after,
    p_over: s.over, p_winner: s.winner, p_reason: s.reason, p_tell: by ? (by === g.p0 ? g.p1 : g.p0) : null });
}
// the turn's time is up. One side missed: offense missing loses the down (no gain); defense missing gives the offense ten yards and the same down again
// (a first down if that reaches the marker, a touchdown if it reaches the end zone). Two missed in a row by the same player: they surrender.
// Both missed: the first time nothing happens and the turn gets its time again; the second time in a row the game ends a draw
async function expire(g: any) {
  if (!g || g.status !== 'active') return;
  if (g.resolving) return resolve(g, '');
  if (Date.parse(g.turn_at) + g.rules.hours * 3600000 > Date.now()) return;
  const plans = await rpc('srv_plans', { p_game: g.id, p_turn: g.turn }), sent = [!!plans[g.p0], !!plans[g.p1]], st = g.state;
  if (sent[0] && sent[1]) return resolve(g, '');
  if (!sent[0] && !sent[1]) {
    if ((st.both | 0) >= 1) return rpc('srv_resolve', { p_game: g.id, p_turn: g.turn, p_play: { missed: 'both', los: st.los, down: st.down, offense: st.offense, after: st }, p_after: st, p_over: true, p_winner: null, p_reason: 'expired', p_tell: null });
    return rpc('srv_again', { p_game: g.id, p_turn: g.turn, p_state: { ...st, both: 1 } });
  }
  const miss = sent[0] ? 1 : 0, o = st.offense, los = st.los ?? g.rules.startYard ?? BB.CONFIG.field.startYard, F = BB.CONFIG.field, fd = BB.CONFIG.rules.firstDownAt;
  let a: any;
  if (miss === o) a = advance(g, { type: 'incomplete' });
  else { const nl = Math.min(F.length, los + 10), first = !!(fd && !firstDownEarned(g) && los < fd && nl >= fd); a = nl >= F.length ? { td: true, over: true, los, down: st.down } : { los: nl, down: first ? 1 : st.down, first, over: false }; }
  const s = settle({ ...g, state: { ...st, los } }, a, miss === o, miss);
  await rpc('srv_resolve', { p_game: g.id, p_turn: g.turn, p_play: { missed: miss, los, down: st.down, offense: o, after: s.after, td: !!a.td }, p_after: s.after,
    p_over: s.over, p_winner: s.winner, p_reason: s.reason, p_tell: null });
}
async function view(id: string, uid: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const snapshot = await rpc('srv_player_view', { p_game: id, p_user: uid });
    if (!snapshot || snapshot.game.status !== 'active' || snapshot.game.forms) return snapshot;
    await deal(snapshot.game);
  }
  throw new Error('Game advanced while preparing the view');
}

/* ---------- pushes: web push with no payload (a signed header is all it needs), Apple's service when its four secrets are set ---------- */
const enc = new TextEncoder(), b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function jwt(key: CryptoKey, head: any, claims: any) {
  const body = b64u(enc.encode(JSON.stringify(head))) + '.' + b64u(enc.encode(JSON.stringify(claims)));
  return body + '.' + b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(body)));
}
const EC = { name: 'ECDSA', namedCurve: 'P-256' };
async function vapid() {             // the web-push key pair: made here on first use, kept in the database, the private half never leaves the server
  let v = await rpc('srv_kv', { p_key: 'vapid' });
  if (!v) {
    const k = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']) as CryptoKeyPair;
    v = await rpc('srv_kv', { p_key: 'vapid', p_value: { jwk: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)) } });
  }
  return v;
}
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const TEXT: Record<string, string> = { turn: 'Your move.', remind: 'Your move. 2 hours left.', last: 'Your move. 10 minutes left.', missed: 'A turn was missed.', queue: 'Nobody turned up to play. Try again any time.', invite: 'Someone wants a game.', friend: 'Someone wants to be friends.', over: 'A game has finished.' };
async function flush() {
  const items: any[] = await rpc('srv_outbox', {}); if (!items.length) return 0;
  const now = Math.floor(Date.now() / 1000), E = (k: string) => Deno.env.get(k);
  let web: any = null, webKey: CryptoKey | null = null, apns: string | null = null, n = 0;
  for (const it of items) {
    let outcome = 'retry';
    const signal = AbortSignal.timeout(7000);
    try {
      let res: Response;
      if (it.sub === 'web') {
        const u = new URL(it.endpoint); if (u.protocol !== 'https:' || !PUSH_HOSTS.test(u.hostname)) { outcome = 'invalid'; continue; }
        if (!web) { web = await vapid(); webKey = await crypto.subtle.importKey('jwk', web.jwk, EC, false, ['sign']); }
        const t = await jwt(webKey!, { typ: 'JWT', alg: 'ES256' }, { aud: u.origin, exp: now + 43200, sub: SITE });
        res = await fetch(it.endpoint, { method: 'POST', signal, redirect: 'error', headers: { TTL: '86400', Urgency: 'high', Authorization: `vapid t=${t}, k=${web.pub}` } });
      } else {
        if (!E('APNS_KEY') || !E('APNS_KEY_ID') || !E('APNS_TEAM_ID') || !E('APNS_TOPIC') || !/^[0-9a-f]{32,200}$/i.test(it.endpoint)) continue;      // not set up yet
        if (!apns) {
          const der = Uint8Array.from(atob(E('APNS_KEY')!.replace(/-----[A-Z ]+-----|\s/g, '')), c => c.charCodeAt(0));
          apns = await jwt(await crypto.subtle.importKey('pkcs8', der, EC, false, ['sign']), { alg: 'ES256', kid: E('APNS_KEY_ID') }, { iss: E('APNS_TEAM_ID'), iat: now });
        }
        res = await fetch(`https://${E('APNS_HOST') || 'api.push.apple.com'}/3/device/${it.endpoint}`, { method: 'POST', signal, redirect: 'error',
          headers: { authorization: 'bearer ' + apns, 'apns-topic': E('APNS_TOPIC')!, 'apns-push-type': 'alert' },
          body: JSON.stringify({ aps: { alert: { title: "Turkey Bowl '94", body: TEXT[it.kind] || 'News from the backyard.' }, sound: 'default' }, game: it.game }) });
      }
      if (res.ok) { outcome = 'sent'; n++; }
      else if (res.status === 404 || res.status === 410) outcome = 'invalid';
      await res.body?.cancel();
    } catch (_) {
      // A temporary provider failure retries only this delivery.
    } finally {
      try { await rpc('srv_ack_push', { p_id: it.id, p_attempt: it.attempt, p_outcome: outcome }); }
      catch (_) { console.error('Push acknowledgement failed; lease will expire', it.id); }
    }
  }
  return n;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  try {
    const b = await req.json().catch(() => ({})), act = b && b.action;
    if (act === 'flush') return json({ sent: await flush() });
    if (act === 'expire') {      // the sweep's nudge: turns whose time is up. Needs no sign-in: it only does what the clock already says is due
      await sim(); let n = 0;
      for (const id of (await rpc('srv_expired', {})) || []) { try { await expire(await game(id)); n++; } catch (e) { console.error(e); } }
      return json({ expired: n });
    }
    const uid = await who(req); if (!uid) return json({ error: 'Sign in first' }, 401);
    if (act === 'vapid') return json({ key: (await vapid()).pub });
    if ((act !== 'open' && act !== 'plan') || !UUID.test(b.game || '')) return json({ error: 'Bad request' }, 400);
    await sim();
    let g = await game(b.game); if (!g || (g.p0 !== uid && g.p1 !== uid)) return json({ error: 'No such game' }, 404);
    if (g.status === 'active' && (g.resolving || Date.parse(g.turn_at) + g.rules.hours * 3600000 <= Date.now())) {
      if (g.resolving) {
        try { await expire(g); }
        catch (_) { console.error('Play pending resolution', g.id, g.turn); }
      } else await expire(g);
      g = await game(g.id);
    }
    g = await deal(g);
    if (!g) return json({ error: 'No such game' }, 404);
    if (act === 'plan' && g.status === 'active' && g.forms && g.turn === b.turn) {
      const side = g.p0 === uid ? 0 : 1, off = g.state.offense === side;
      const plan = clean(b.plan, off ? g.forms.off : g.forms.def, BB.teamNames(TEAM[side], off ? 'off' : 'def'), off);
      const submitted = await rpc('srv_plan', { p_game: g.id, p_turn: g.turn, p_user: uid, p_plan: plan });
      if (submitted >= 2) {
        try { await resolve(g, uid); }
        catch (_) { console.error('Play queued for resolution', g.id, g.turn); }
      } else if (submitted === 0) {
        // The deadline may have passed while the plan was being prepared.
        await expire(await game(g.id));
      }
      g = await deal(await game(g.id));
    }
    const snapshot = g && await view(g.id, uid);
    return snapshot ? json(snapshot) : json({ error: 'No such game' }, 404);
  } catch (e) { console.error(e); return json({ error: 'Something went wrong. Try again.' }, 500); }
});
