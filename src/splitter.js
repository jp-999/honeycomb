/* Honeycomb Hub · Video splitter. One big screen recording goes in. Out comes one file where possible, which keeps the
   recording together: an exact copy, if that is small enough, or else a smaller one. If neither fits or can be made here,
   it's parts in the same quality.
   It never leaves the device. The work on the files themselves is in src/mp4.js. */
(function (root) {
  'use strict';
  const HC = root.HC, esc = HC.esc, I = HC.icon, rich = HC.rich, E = HC.mp4, doc = root.document, nav = root.navigator || {};
  /* limits: the upload limits to choose from, in MB. small: what a smaller copy keeps: its short side, its pictures a
     second, and the bits a second for a picture of 1080 × 1920 (other sizes in step). */
  const cfg = HC.splitter = { limits: [500, 1000, 2000, 5000], usual: 1000, limit: 0, small: { side: 1080, fps: 30, bits: 3.5e6 } };
  let upTo = 0;
  const T = (k, v) => HC.fmt(k.split('.').reduce((a, b) => a[b], HC.D.tools.splitter), v), TT = () => HC.D.tools.splitter;
  const limitTo = (mb) => { upTo = cfg.limits.indexOf(mb) >= 0 ? mb : cfg.usual; cfg.limit = upTo * 0.99e6; };
  const label = (mb) => (mb < 1000 ? `${mb} MB` : `${mb / 1000} GB`), under = () => T('under', { n: label(upTo) });
  limitTo(HC.state.pref.upTo);
  const MODELS = () => (HC.type() === 'three' ? [['gemini-agent', 'Gemini Agent'], ['dots', 'Dots'], ['muse', 'Muse']] : [['task', 'Task'], ['gpt', 'GPT_ShoppingResearch']]);
  const PREVIEW = HC.variant === 'artifact', COPY = 'splitter-copy-', DAY = 864e5;
  /* The recording at hand. It lives here, not in the page: the rest of the hub can be used meanwhile. */
  const fresh = (model) => ({ file: null, url: '', movie: null, err: '', opening: false, model: model || '', go: false, mode: 'same', same: null, small: null, can: null, why: '', job: null, film: null, cheered: false });
  let S = fresh(), host = null, busy = false;
  const here = () => (host && host.isConnected ? host : null), now = () => S[S.mode], modelName = () => (MODELS().filter((m) => m[0] === S.model)[0] || [])[1] || '';

  const size = (b) => { const mb = b / 1e6; return mb >= 999.5 ? `${(mb / 1000).toFixed(2)} GB` : `${mb < 9.95 ? Math.max(mb, 0.1).toFixed(1) : Math.round(mb)} MB`; };
  const time = (s) => { const x = Math.round(s), m = Math.floor(x / 60), p = (n) => String(n).padStart(2, '0'); return m < 60 ? `${m}:${p(x % 60)}` : `${Math.floor(m / 60)}:${p(m % 60)}:${p(x % 60)}`; };
  const many = (n) => (n === 1 ? T('onePiece') : T('nParts', { n }));
  const name = (k, n, type, model) => [model || S.model || 'model', 'recording', ...(n > 1 ? [`part${k + 1}`] : [])].join('_') + '.' + type;
  /* A file is saved under one model's name (p.saved). For another model the same files are offered again, as not saved yet;
     what was made (parts, smaller copy) stays. p.kept remembers that it was saved at least once, under any name: then
     nothing is lost when the page closes, and a download may still be reading it. */
  const known = (id) => MODELS().some((m) => m[0] === id);
  function setModel(id) {
    if (S.model === id) return; S.model = id; S.cheered = false;
    [S.same, S.small].forEach((x) => { if (!x) return; x.where = ''; (x.parts || []).forEach((p) => { p.saved = false; }); });
  }
  /* The recording as it is fits under the limit, so nothing has to be made. And: it doesn't, but an exact copy does. */
  const fitsAsIs = () => !!S.file && S.file.size <= cfg.limit, exact = () => !fitsAsIs() && !!(S.same && S.same.ok && S.same.parts && S.same.parts.length === 1);
  const say = (t) => { const el = here() && HC.$('#vs-say', host); if (el) el.textContent = HC.plain(t); };

  /* ---------- the work ---------- */
  const forget = (x) => { const u = ((x && x.parts) || []).map((p) => p.url); if (u.length) root.setTimeout(() => u.forEach((a) => URL.revokeObjectURL(a)), 6e4); };
  async function cut(x, n) {
    const parts = n ? E.split(x.movie, n) : E.fewest(x.movie, cfg.limit); if (!parts || parts.some((p) => p.size > cfg.limit)) return false;
    const ok = await E.check(x.movie, parts); forget(x);
    x.parts = parts.map((p) => ({ ...p, url: URL.createObjectURL(p.blob), saved: false })); x.ok = ok; x.min = x.min || parts.length; x.where = ''; return true;
  }
  async function measure(s) {
    const lim = cfg.limit, again = async (x) => { x.min = 0; x.full = false; if (await cut(x)) return true; forget(x); x.parts = null; return false; };
    const fits = await again(s.same); if (s.small && !(await again(s.small))) { if (s.small.movie.name) toss(s.small.movie.name); s.small = null; }
    s.can = await E.able(s.same.movie, { ...cfg.small, any: !fits }); if (lim !== cfg.limit) { await measure(s); return; }
    const big = s.file.size > lim; s.go = big || !!(s.job || s.small);
    /* An exact copy in one file is best. Then one smaller file, if it can be made here and will fit. Otherwise parts. */
    const one = big && fits && s.same.parts.length === 1 && s.same.ok;
    if (!s.job && !s.small) s.mode = !one && (!fits || (big && s.can && s.can.ok && s.can.bytes < lim)) ? 'small' : 'same';
  }
  async function take(file) {
    letGo(); const s = S = Object.assign(fresh(S.movie ? '' : S.model), { file, opening: true }); paint();
    try { const m = await E.open(file); if (S !== s) return; s.url = URL.createObjectURL(file); s.same = { movie: m }; await measure(s); if (S !== s) return; s.movie = m; }
    catch (e) { if (S !== s) return; s.err = /^Not(Readable|Found)Error$/.test(e && e.name) ? 'gone' : TT().err[e && e.code] ? e.code : 'odd'; s.file = null; }
    s.opening = false; paint(true); if (s.err) return;
    const h = here() && HC.$('#vs-rec h2', host); if (h) h.focus({ preventScroll: true }); if (here()) show(HC.$('#vs-rec', host)); film(s);
  }
  function letGo() { const s = S; if (s.job) s.job.end(); forget(s.same); forget(s.small); if (s.url) root.setTimeout(() => URL.revokeObjectURL(s.url), 6e4); if (s.small && s.small.movie.name) root.setTimeout(() => toss(s.small.movie.name), s.small.parts.some((p) => p.kept) ? 6e5 : 0); }
  const toss = (id) => { try { nav.storage.getDirectory().then((d) => d.removeEntry(id)).catch(() => null); } catch (e) { /* this browser keeps no copies */ } };
  async function sweep() { try { const d = await nav.storage.getDirectory(), old = []; for await (const id of d.keys()) if (id.startsWith(COPY) && Date.now() - Number(id.slice(COPY.length)) > DAY) old.push(id); old.forEach(toss); } catch (e) { /* nothing kept */ } }

  /* The smaller copy, in a worker so the page stays quick; where a page may not start one, in the page. */
  function shrink() {
    const s = S, o = { ...cfg.small, name: COPY + Date.now() }, t0 = Date.now(); let quit = () => {};
    const job = s.job = { p: 0, left: 0, end() { s.job = null; quit(); awake(false); toss(o.name); } };
    const step = (p) => { if (s.job !== job) return; const spent = (Date.now() - t0) / 1000; job.p = p; job.left = p < 0.02 ? 0 : spent / p - spent; gauge(); };
    const fail = (code) => { if (s.job !== job) return; job.end(); s.why = TT().cant[code] ? code : 'broke'; if (S === s) { steps(); say(TT().cant[s.why][0]); } };
    const done = async (m) => {
      if (s.job !== job) return; const x = { movie: m };
      try { if (Math.abs(m.end - s.movie.end) > 0.5 || !(await cut(x)) || !x.ok) { fail('broke'); return; } } catch (e) { fail('broke'); return; }
      if (s.job !== job) return; s.job = null; s.small = x; awake(false); if (S !== s) return;
      if (!here()) ready(); steps(true); say(T('copyIs', { n: size(x.parts.reduce((n, p) => n + p.size, 0)), u: many(x.parts.length) })); const li = here() && S.mode === 'small' && HC.$('.vs-part', host); if (li) HC.burst(li, 14);
    };
    const inPage = () => { let off = false; quit = () => { off = true; }; E.shrink(s.movie, { ...o, on: step, stopped: () => off }).then(done, (e) => fail(e && e.code)); };
    s.why = ''; awake(true);
    try {
      const src = URL.createObjectURL(new Blob([`(${E.source})().serve(self)`], { type: 'text/javascript' })), w = new root.Worker(src); let up = false;
      quit = () => w.terminate(); w.onerror = (e) => { e.preventDefault(); w.terminate(); URL.revokeObjectURL(src); if (up) fail('broke'); else inPage(); };
      w.onmessage = ({ data }) => { if (data.ready) { up = true; URL.revokeObjectURL(src); w.postMessage({ file: s.file, o }); } else if (data.p !== undefined) step(data.p); else { w.terminate(); if (data.done) done(data.done); else fail(data.fail); } };
    } catch (e) { inPage(); }
  }
  /* Ready while someone reads another page: a bee says so, and leads back. */
  function ready() { const el = HC.h(`<a class="vs-ready" href="#splitter" role="status">${HC.art.bee()}<span><b>${esc(T('readyTitle'))}</b><small>${esc(T('readyText'))}</small></span>${I('arrow', 18)}</a>`), gone = () => { root.removeEventListener('hashchange', gone); el.remove(); }; doc.body.appendChild(el); root.addEventListener('hashchange', gone); }
  let glow = null, working = false;
  async function awake(on) { working = on; if (glow) { glow.release().catch(() => null); glow = null; } if (!on || !nav.wakeLock) return; let h = null; try { h = await nav.wakeLock.request('screen'); } catch (e) { /* it may go dark */ } if (h && working && !glow) glow = h; else if (h) h.release().catch(() => null); }

  /* A strip of pictures from the recording. Only for looks: where the browser can't play it, the honeycomb stays. */
  async function film(s) {
    const box = here() && HC.$('.vs-frames', host); if (!box || s.film) return;
    const m = s.movie, wide = (m.turned ? m.h / m.w : m.w / m.h) || 1.6, n = Math.max(4, Math.min(20, Math.round(box.clientWidth / (box.clientHeight * wide)))); s.film = { n, list: [] }; slots(s);
    const v = doc.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = s.url;
    const until = (type, ms) => new Promise((ok, no) => { const over = (f) => () => { root.clearTimeout(t); v.removeEventListener(type, good); v.removeEventListener('error', bad); f(); }, good = over(ok), bad = over(no), t = root.setTimeout(bad, ms); v.addEventListener(type, good); v.addEventListener('error', bad); });
    try { await until('loadeddata', 12000); const keys = (m.starts || []).map((x) => x.t); let was = 0;
      for (let k = 0; k < n && S === s; k++) { const want = m.end * (k + 0.5) / n; let at = 0; for (const t of keys) if (t <= want) at = t; if (at !== was) { was = at; v.currentTime = at + 0.01; await until('seeked', 5000); } const c = doc.createElement('canvas'); c.height = 150; c.width = Math.max(1, Math.round(150 * wide)); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); s.film.list[k] = c; slots(s); }
    } catch (e) { /* the honeycomb stays */ }
    v.removeAttribute('src'); v.load();
  }
  function slots(s) { const box = here() && S === s && s.film && HC.$('.vs-frames', host); if (!box) return; if (box.children.length !== s.film.n) box.innerHTML = '<i></i>'.repeat(s.film.n); s.film.list.forEach((c, k) => { if (c && c.parentNode !== box.children[k]) box.children[k].appendChild(c); }); }

  /* ---------- what it looks like ---------- */
  const note = (tone, [t, x]) => HC.callout({ tone, title: t, text: x }), head = (k, t) => `<h2 tabindex="-1">${HC.art.hex(k)} ${esc(t)}</h2>`;
  function put(id, html) {
    const el = here() && HC.$('#' + id, host); if (!el) return null; const on = el.contains(doc.activeElement) ? doc.activeElement.getAttribute('data-vs') : ''; el.innerHTML = html; el.hidden = !html;
    const twin = { less: 'more', more: 'less', shrink: 'stop', stop: 'shrink' }[on], b = on && (HC.$(`[data-vs="${on}"]:not([disabled])`, el) || (twin && HC.$(`[data-vs="${twin}"]:not([disabled])`, el))); if (b) b.focus({ preventScroll: true }); return el;
  }
  const show = (el) => { if (!el || el.hidden) return; const r = el.getBoundingClientRect(); if (r.top > root.innerHeight * 0.75 || r.top < 0) el.scrollIntoView({ block: 'start', behavior: HC.reduced() ? 'auto' : 'smooth' }); };
  const jar = (lv, inner) => `<span class="vs-jar" style="--lv:${lv}" aria-hidden="true"><i></i>${inner ? `<b>${inner}</b>` : ''}</span>`;
  const art = () => { const holes = [9, 18, 27, 36, 45, 54].map((y) => `<rect x="45" y="${y}" width="4" height="5" rx="1"/><rect x="71" y="${y}" width="4" height="5" rx="1"/>`).join(''); return `<span class="vs-art" aria-hidden="true"><svg viewBox="0 0 120 106" focusable="false"><g class="vs-strip"><rect fill="#3A2E14" x="42" y="4" width="36" height="64" rx="5"/><g fill="#FFF3D0">${holes}</g><rect fill="#FFF3D0" x="52" y="9" width="16" height="23" rx="2.5"/><rect fill="#FFC838" x="52" y="36" width="16" height="23" rx="2.5"/></g><path fill="#F5A800" d="M24 74c8-6 16 4 24 0s16-4 24 0 16 4 24 0v14a13 13 0 0 1-13 13H37a13 13 0 0 1-13-13z"/><path class="vs-glass" d="M31 51h58a7 7 0 0 1 7 7v30a13 13 0 0 1-13 13H37a13 13 0 0 1-13-13V58a7 7 0 0 1 7-7z"/><rect fill="#C77F00" x="27" y="43" width="66" height="10" rx="5"/></svg>${HC.art.bee()}</span>`; };
  const limits = () => `<div class="vs-limit"><b id="vs-ll">${esc(T('limit'))}</b><div class="seg" role="group" aria-labelledby="vs-ll">${cfg.limits.map((mb) => `<button type="button" data-vs="limit:${mb}" aria-pressed="${mb === upTo}">${label(mb)}</button>`).join('')}</div><small>${esc(T('limitHint', { n: label(cfg.usual) }))}</small></div>`;
  const empty = () => `${S.err ? note('no', TT().err[S.err]) : ''}<label class="vs-drop${S.opening ? ' busy' : ''}"><input class="sr-only" type="file" accept=".mp4,.mov,.m4v,video/mp4,video/quicktime" data-vs-file${S.opening ? ' disabled' : ''}>${art()}<b>${esc(S.opening ? T('opening') : S.model ? T('dropFor', { m: modelName() }) : T('drop'))}</b><span>${esc(T('sub'))}</span><span class="btn pri big">${I('record', 20)} ${esc(T('choose'))}</span><small>${esc(T('orDrop'))}</small></label>
    <ul class="vs-why">${[['lock', 0], ['ok', 1], ['sparkle', 2]].map(([ic, k]) => `<li>${I(ic, 17)} ${esc(TT().why[k])}</li>`).join('')}</ul>${limits()}`;
  const card = () => { const m = S.movie, up = m.turned ? [m.h, m.w] : [m.w, m.h]; return `${head(1, T('yours'))}<div class="vs-file"><div class="vs-fh"><div><b>${esc(S.file.name)}</b><small>${size(S.file.size)} · ${time(m.end)} · ${up[0]} × ${up[1]}</small></div><button type="button" class="btn sm" data-vs="other">${I('redo', 15)} ${esc(T('change'))}</button></div><div class="vs-film" aria-hidden="true"><div class="vs-frames"></div><div class="vs-cuts"></div></div><div class="vs-verdict"></div>${limits()}</div>`; };
  function verdict(anim) {
    const el = here() && HC.$('.vs-verdict', host); if (!el) return; const x = now(), parts = (x && x.parts) || [], n = parts.length, end = S.movie.end, big = S.file.size > cfg.limit, light = S.can && S.can.why !== 'small';
    const other = HC.$('[data-vs="other"]', host); if (other) other.hidden = !!S.job;
    if (!S.go) el.innerHTML = `<div class="vs-fits">${HC.art.bee()}<div><b>${esc(T('fits'))}</b><p>${esc(T('fitsText', { a: size(S.file.size), b: label(upTo) }))}</p><div class="row">${light ? `<button type="button" class="btn sm" data-vs="lighter">${I('jar', 16)} ${esc(T('lighter'))}</button>` : ''}<button type="button" class="btn sm" data-vs="split">${I('scissors', 16)} ${esc(T('splitAnyway'))}</button></div></div></div>`;
    else { const all = parts.reduce((a, p) => a + p.size, 0), chip = `<span class="chip${big ? '' : ' ok'}">${I(big ? 'alert' : 'ok', 14)} ${esc(T(big ? 'tooBig' : 'fitsOne'))}</span>`;
      el.innerHTML = S.mode === 'small' && S.small ? `<span class="chip ok">${I('ok', 14)} ${size(S.file.size)} → ${size(all)}</span><span>${rich(T('copyIs', { n: many(n), u: under() }))}</span>` : `${chip}<span>${rich(S.mode === 'small' ? (S.can && S.can.ok ? T('about', { n: size(S.can.bytes) }) : T('cantCopy')) : n > 1 ? T('parts', { n, u: under() }) : n && fitsAsIs() ? T('one') : T(exact() ? 'exact' : 'cantCut'))}</span>`; }
    const box = HC.$('.vs-cuts', host), on = S.go && n > 1; box.className = 'vs-cuts' + (anim ? ' anim' : '') + (n > 9 ? ' tight' : '');
    box.innerHTML = on ? parts.slice(1).map((p) => `<span class="vs-cut" style="--x:${(p.from / end * 100).toFixed(2)}%;--d:${Math.round(p.from / end * 900)}ms"><i>${I('scissors', 15)}</i></span>`).join('') + (anim ? `<span class="vs-fly">${HC.art.bee()}</span>` : '') : '';
  }
  const which = () => `${head(2, T('which'))}<div class="row">${HC.typeSeg()}</div><div class="vs-models" role="group" aria-label="${esc(T('which'))}">${MODELS().map(([id, nm]) => `<button type="button" class="btn" data-vs="model:${id}" aria-pressed="${id === S.model}">${id === S.model ? I('ok', 18) : ''} ${esc(nm)}</button>`).join('')}</div><p class="muted">${esc(T('whichHint'))}</p>`;
  const lv = (b) => Math.min(1, Math.max(0.08, b / cfg.limit)).toFixed(3);
  const item = (p, k, n) => { const f = name(k, n, p.type), inner = p.saved ? `${I('ok', 18)} ${esc(T('saved'))}` : `${I('down', 18)} ${esc(T('download'))}`, cls = `btn ${p.saved ? '' : 'pri'}`; return `<li class="vs-part${p.saved ? ' saved' : ''}" style="--i:${Math.min(k, 9)}">${jar(lv(p.size), n > 1 ? k + 1 : '')}<div><b>${esc(n > 1 ? T('part', { n: k + 1 }) : T('whole'))}</b><code>${esc(f)}</code><small>${size(p.size)} · ${esc(T('range', { a: time(p.from), b: time(p.to) }))}</small></div><div class="row"><button type="button" class="btn ghost" data-vs="play:${k}" aria-expanded="false">${I('play', 18)} ${esc(T('play'))}</button>${PREVIEW ? `<button type="button" class="${cls}" data-vs="save:${k}">${inner}</button>` : `<a class="${cls}" href="${p.url}" download="${esc(f)}" data-vs="save:${k}">${inner}</a>`}</div></li>`; };
  const folder = () => !PREVIEW && typeof root.showDirectoryPicker === 'function' && root.self === root.top;
  function save() {
    const x = now(), can = S.can, n = x && x.parts ? x.parts.length : 0, light = can && can.why !== 'small', job = S.job;
    const seg = light ? `<div class="seg" role="group"><button type="button" data-vs="mode:small" aria-pressed="${S.mode === 'small'}">${esc(T('modeSmall'))}<span class="vs-sp"></span></button><button type="button" data-vs="mode:same" aria-pressed="${S.mode === 'same'}"${S.same.parts ? '' : ' disabled'}>${esc(T(exact() ? 'modeExact' : 'modeSame'))}</button></div>` : '';
    const count = n && S.mode === 'same' && !exact() ? `<div class="vs-count" role="group" aria-label="${esc(T('count'))}"><span>${esc(T('count'))}</span><button type="button" data-vs="less" aria-label="${esc(T('less'))}"${n <= x.min ? ' disabled' : ''}>−</button><b aria-live="polite">${n}</b><button type="button" data-vs="more" aria-label="${esc(T('more'))}"${x.full ? ' disabled' : ''}>+</button></div>` : '';
    let body;
    if (S.mode === 'small' && !S.small) {
      const stop = S.why || (can && !can.ok ? can.why : '');
      body = job ? `<div class="vs-work"><div class="vs-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i><span>${HC.art.bee()}</span></div><div class="row"><p><b class="vs-left"></b> ${esc(T('work'))}</p><button type="button" class="btn sm" data-vs="stop">${I('x', 16)} ${esc(T('stop'))}</button></div></div>`
        : `${stop && TT().cant[stop] ? note(stop === 'broke' || stop === 'space' ? 'no' : 'warn', TT().cant[stop]) : ''}${can && can.ok ? `<div class="vs-offer">${jar(lv(can.bytes))}<div><b>${esc(T('offer', { a: size(can.bytes), b: size(S.file.size) }))}</b><p>${esc(T('offerText'))}</p></div><button type="button" class="btn pri" data-vs="shrink">${I('jar', 18)} ${esc(T(S.why ? 'tryAgain' : 'make'))}</button></div>` : ''}`;
    } else if (!x.ok) body = note('no', TT().bad);
    else if (n === 1 && S.mode === 'same' && fitsAsIs()) body = `<p>${esc(T('one'))}</p>`; /* nothing to save: the recording itself goes up */
    else body = `<ol class="vs-parts">${x.parts.map((p, k) => item(p, k, n)).join('')}</ol><div class="row vs-foot"><p>${I('ok', 17)} ${esc(T('checked', { t: time(x.movie.end) }))}</p>${n > 1 && folder() && !x.parts.every((p) => p.saved) ? `<button type="button" class="btn sm" data-vs="all">${I('folder', 17)} <span>${esc(T('all'))}</span></button>` : ''}</div><p id="vs-saved" role="status"${x.where ? '' : ' hidden'}>${x.where ? rich(T('allDone', { d: x.where })) : ''}</p>`;
    return `${head(3, T(n > 1 ? 'saveParts' : 'save'))}${seg || count ? `<div class="row vs-opts">${seg}${count}</div>` : ''}${light ? `<p class="muted vs-tip">${rich(T(exact() ? 'exactTip' : 'modeTip'))}</p>` : ''}${body}`;
  }
  const upload = () => { const n = now().parts.length; return `${head(4, T('upload'))}<p>${rich(T('uploadText', { what: T(n > 1 ? 'theParts' : 'theFile') }))}</p>${n > 1 ? note('warn', ['', T('leaveNone')]) : ''}<div class="row"><b>${esc(T('again'))}</b>${MODELS().filter((m) => m[0] !== S.model).map(([id, nm]) => `<button type="button" class="btn sm" data-vs="next:${id}">${esc(nm)}</button>`).join('')}</div>`; };
  function steps(anim) { if (!here() || !S.movie) return; const on = S.go && S.model, x = now(); verdict(anim); put('vs-model', S.go ? which() : ''); const el = put('vs-save', on ? save() : ''); if (el) el.classList.toggle('anim', !!anim); put('vs-upload', on && x && x.parts && x.ok && !(S.mode === 'same' && x.parts.length < 2 && fitsAsIs()) ? upload() : ''); if (S.job) gauge(); }
  function paint(anim) { if (!here()) return; put('vs-rec', S.movie ? card() : empty()); if (S.movie) { slots(S); steps(anim); } else ['vs-model', 'vs-save', 'vs-upload'].forEach((id) => put(id, '')); }
  function gauge() { const j = S.job, w = here() && j && HC.$('.vs-work', host), p = j ? Math.floor(j.p * 100) : 0, sp = here() && HC.$('.vs-sp', host); if (sp) sp.textContent = j ? ` · ${p}%` : ''; if (!w) return; const b = HC.$('.vs-bar', w); b.setAttribute('aria-valuenow', p); b.style.setProperty('--p', p); HC.$('.vs-left', w).textContent = `${p}% · ` + (!j.left ? T('ready') : j.left < 50 ? T('soon') : T('left', { n: Math.round(j.left / 60) || 1 })); }

  /* ---------- pressing things ---------- */
  /* Saving can take a while (a question first, then the disk). w remembers what it was for: the recording, its version, the
     model. If another recording or model is on screen when it's done, nothing there is marked as saved, and nothing is said. */
  const ticket = () => ({ s: S, x: now(), model: S.model }), still = (w) => S === w.s && w.s.model === w.model;
  function saved(p, w) {
    if (!p) return; p.kept = true;
    if (!still(w) || !w.x.parts || w.x.parts.indexOf(p) < 0 || p.saved) return;
    p.saved = true; const all = w.x.parts.every((q) => q.saved);
    root.setTimeout(() => { if (S !== w.s) return; steps(); if (!all || w.s.cheered || !still(w) || now() !== w.x) return; w.s.cheered = true; const up = here() && HC.$('#vs-upload', host); if (up) { HC.burst(HC.$('.hx', up), 14); show(up); } HC.flyBy(); }, 80);
  }
  const tell = (t) => { const el = here() && HC.$('#vs-saved', host); if (el) { el.textContent = t; el.hidden = !t; } };
  /* In a Claude preview a page can't start a download itself: Claude saves the file, and asks first. */
  async function inPreview(k) { const w = ticket(), x = w.x, p = x.parts[k], filename = name(k, x.parts.length, p.type, w.model); let d = null; tell(''); const cant = () => { if (still(w)) tell(T('viewer')); }; try { d = await Promise.race([root.claude.use('downloads'), new Promise((ok) => root.setTimeout(ok, 12000, null))]); } catch (e) { d = null; } if (!d || p.type === 'mov') { cant(); return; } try { await d.save({ filename, data: p.blob }); saved(p, w); } catch (e) { if (!e || e.code !== 'declined') cant(); } }
  async function every(btn) {
    const w = ticket(), x = w.x, parts = x.parts.slice(), n = parts.length, base = (w.model || 'model') + '_recording'; let top; tell('');
    try { top = await root.showDirectoryPicker({ mode: 'readwrite' }); } catch (e) { if (e.name !== 'AbortError') tell(T('noFolder')); return; }
    btn.disabled = true;
    try { let dir = base; for (let k = 2; ; k++) { try { await top.getDirectoryHandle(dir); } catch (e) { if (e.name === 'NotFoundError') break; if (e.name !== 'TypeMismatchError') throw e; } dir = `${base} (${k})`; }
      const to = await top.getDirectoryHandle(dir, { create: true }); for (let k = 0; k < n; k++) await parts[k].blob.stream().pipeTo(await (await to.getFileHandle(name(k, n, parts[k].type, w.model), { create: true })).createWritable());
      parts.forEach((p) => { p.kept = true; });
      if (!still(w) || x.parts.length !== n || parts.some((p) => x.parts.indexOf(p) < 0)) { if (S === w.s) steps(); return; }
      x.where = dir; parts.forEach((p, k) => { if (k < n - 1) p.saved = true; }); saved(parts[n - 1], w);
    } catch (e) { btn.disabled = false; if (still(w)) tell(T('noSave')); }
  }
  function play(k, btn) {
    const li = btn.closest('.vs-part'), old = HC.$('video', li); HC.$$('.vs-part', host).forEach((x) => { const v = HC.$('video, .vs-noplay', x); if (v) v.remove(); const b = HC.$('[data-vs^="play:"]', x); b.setAttribute('aria-expanded', 'false'); b.innerHTML = `${I('play', 18)} ${esc(T('play'))}`; }); if (old) return;
    const v = doc.createElement('video'); v.controls = true; v.playsInline = true; v.src = now().parts[k].url; v.addEventListener('error', () => { if (v.isConnected) v.replaceWith(HC.h(`<p class="vs-noplay">${esc(T('noPlay'))}</p>`)); }); li.appendChild(v); btn.setAttribute('aria-expanded', 'true'); btn.innerHTML = `${I('x', 18)} ${esc(T('close'))}`; const p = v.play(); if (p && p.catch) p.catch(() => {});
  }
  async function count(d) { const x = now(); let n = x.parts.length + d; for (let k = 0; k < 5 && n >= x.min; k++, n += d) if (await cut(x, n)) { x.full = false; steps(true); say(many(n)); return; } if (d > 0) { x.full = true; steps(); } }
  const DO = {
    other() { letGo(); S = fresh(); paint(); show(host); }, next(id) { letGo(); S = fresh(id); paint(); show(host); const i = HC.$('[data-vs-file]', host); if (i) i.click(); },
    model(id) { const first = !S.model; setModel(id); steps(first); if (first) show(HC.$('#vs-save', host)); },
    async split() { S.go = true; S.mode = 'same'; if (S.same.parts && S.same.parts.length < 2) { S.same.min = 1; await cut(S.same, 2).catch(() => {}); } steps(true); show(HC.$('#vs-model', host)); }, lighter() { S.go = true; S.mode = 'small'; steps(true); show(HC.$('#vs-model', host)); },
    mode(id) { if (S.mode !== id) { S.mode = id; steps(true); } },
    async limit(mb) { if (+mb === upTo) return; limitTo(+mb); HC.state.pref.upTo = upTo; HC.save(); HC.$$('[data-vs^="limit:"]', host).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-vs') === 'limit:' + upTo))); const s = S; if (!s.movie) return; await measure(s); if (S === s) steps(true); },
    async less() { await count(-1); }, async more() { await count(1); }, shrink() { shrink(); steps(); }, stop() { if (S.job) S.job.end(); steps(); }, play(k, b) { play(+k, b); }, save(k) { if (PREVIEW) return inPreview(+k); const w = ticket(); saved(w.x.parts[+k], w); }, all(_, b) { return every(b); }
  };
  async function press(e) { const b = e.target.closest('[data-vs]'); if (!b || b.disabled) return; const [what, arg] = b.getAttribute('data-vs').split(':'); if (busy) { e.preventDefault(); return; } const r = DO[what] && DO[what](arg, b); if (r && r.then) { busy = true; try { await r; } catch (x) { S = Object.assign(fresh(), { err: 'gone' }); paint(); } finally { busy = false; } } }
  const files = (e) => here() && e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0, over = (on) => { const d = here() && HC.$('.vs-drop', host); if (d) d.classList.toggle('over', on); };
  doc.addEventListener('dragover', (e) => { if (files(e)) { e.preventDefault(); over(true); } }); doc.addEventListener('dragleave', (e) => { if (files(e) && !e.relatedTarget) over(false); });
  doc.addEventListener('drop', (e) => { if (!files(e)) return; e.preventDefault(); over(false); const f = e.dataTransfer.files; if (f.length && !S.opening && !S.job && !busy) take(f[0]); });
  doc.addEventListener('visibilitychange', () => { if (S.job && doc.visibilityState === 'visible') awake(true); });
  doc.addEventListener('hc:type', () => { if (known(S.model)) { if (here() && S.movie) steps(); return; } setModel(''); if (S.movie) steps(); else paint(); });
  root.addEventListener('beforeunload', (e) => { if (S.job || (S.small && S.mode === 'small' && S.small.parts.some((p) => !p.kept))) { e.preventDefault(); e.returnValue = ''; } });
  root.setTimeout(sweep, 4000);

  HC.splitterPage = (el) => {
    host = el;
    /* Two models may have become three on another page: a model that isn't part of the task any more is asked for again. */
    if (S.model && !known(S.model)) setModel('');
    el.innerHTML = `<p class="sr-only" id="vs-say" role="status"></p><section id="vs-rec"></section><section id="vs-model" hidden></section><section id="vs-save" hidden></section><section id="vs-upload" hidden></section><section class="blk"><h2>${esc(TT().good.h)}</h2><div class="qa">${TT().good.items.map(([q, a]) => `<details><summary><span>${esc(q)}</span>${I('chev', 16)}</summary><div><p>${esc(HC.fmt(a, { n: label(cfg.usual) }))}</p></div></details>`).join('')}</div></section>`;
    paint(); if (S.movie && !S.film) root.requestAnimationFrame(() => film(S));
    el.addEventListener('click', press); el.addEventListener('change', (e) => { const f = e.target.matches('[data-vs-file]') && e.target.files[0]; if (f) take(f); });
  };
})(window);
