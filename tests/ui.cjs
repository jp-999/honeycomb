// The hub in a real browser: npm run build && npm run test:ui
// Every page in three languages on a computer and a phone, then everything one can press. Nothing leaves this machine:
// all requests to other sites are stopped, and feedback is caught before it's sent.
//   node tests/ui.cjs pages      only the pages          node tests/ui.cjs -pages      everything else
//   … computer  or  … phone      only on that one        (three terminals: pages, -pages computer, -pages phone)
const { chromium } = require('playwright'), { AsyncLocalStorage } = require('async_hooks');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const ROOT = path.join(__dirname, '..'), DIST = path.join(ROOT, 'dist'), ONLY = (process.argv[2] || '').toLowerCase(), WHERE = process.argv[3] || '', LANGS = ['en', 'de', 'ko'];
const TYPES = { '.html': 'text/html', '.webp': 'image/webp', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(DIST, u === '/' ? 'index.html' : u); if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  const n = fs.statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, b = m && m[2] ? +m[2] : n - 1;
  r.writeHead(m ? 206 : 200, Object.assign({ 'content-type': TYPES[path.extname(f)] || 'text/plain', 'accept-ranges': 'bytes', 'content-length': b - a + 1 }, m ? { 'content-range': `bytes ${a}-${b}/${n}` } : {}));
  fs.createReadStream(f, { start: a, end: b }).pipe(r);
});
const mock = { form: 'https://docs.google.com/forms/d/e/honeycomb_test_placeholder/formResponse', field: 'entry.123456789', usage: false };
let browser, base; const fails = []; let passed = 0; const DEVICE = new AsyncLocalStorage();

/* A fresh visitor. o: { lang (?lang=), locale (the browser's), phone, dark, still, url, form (what the feedback form answers) }
   Without o.phone, it's the device this check is running on. */
async function visit(hash, o = {}) {
  const phone = o.phone === undefined ? DEVICE.getStore() === 'phone' : o.phone;
  const ctx = await browser.newContext({ viewport: phone ? { width: 360, height: 740 } : { width: 1366, height: 900 }, isMobile: phone, hasTouch: phone, locale: o.locale || 'en-US', colorScheme: o.dark ? 'dark' : 'light', reducedMotion: o.still ? 'reduce' : 'no-preference' });
  ctx.setDefaultTimeout(6000); const p = await ctx.newPage(), log = p.log = []; p.sent = []; p.out = []; p.phone = phone;
  p.on('request', (r) => { const u = r.url(); if (!u.startsWith(base) && !/^(data|blob|file):/.test(u)) p.out.push(u); });
  await ctx.route('**/*', (r) => {
    const u = r.request().url();
    if (o.form && u.startsWith(base) && r.request().resourceType() === 'document') {
      // Supply test-only form settings inside the local fixture. No HTTP request leaves the test.
      const source = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
      const body = source.replace(/(<script type="application\/json" id="hub-data">)(.*?)(<\/script>)/s, (_m, a, raw, b) => {
        const data = JSON.parse(raw); data.site.feedback = mock;
        return a + JSON.stringify(data).replace(/</g, '\\u003c') + b;
      });
      return r.fulfill({ contentType: 'text/html', body });
    }
    if (u.startsWith(base) || /^(data|blob|file):/.test(u)) return r.continue();
    if (o.form && u === mock.form) { p.sent.push(r.request().postData()); return o.form === 'fail' ? r.abort() : r.fulfill({ status: 200, body: 'ok' }); }
    log.push('went to ' + u.slice(0, 90)); return r.abort();
  });
  p.on('pageerror', (e) => log.push('error: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) log.push('console: ' + m.text().slice(0, 160)); });
  await p.goto(o.url || `${base}${o.lang ? '?lang=' + o.lang : ''}${hash ? '#' + hash : ''}`); await p.waitForSelector('#view h1');
  p.done = async () => { assert.deepEqual(log, []); await ctx.close(); };
  return p;
}
/* Every check runs on a computer and on a phone. only: 'computer' or 'phone' for what just one of them has, 'once' for a check
   that picks its devices itself or needs none. */
const jobs = [], check = (name, f, only) => { for (const d of only === 'once' ? ['computer'] : only ? [only] : ['computer', 'phone']) { const full = only === 'once' ? name : `${name} (${d})`, n = full.toLowerCase(); if ((ONLY[0] === '-' ? !n.includes(ONLY.slice(1)) : n.includes(ONLY)) && (!WHERE || WHERE === d)) jobs.push([full, () => DEVICE.run(d, f)]); } };
const title = (p) => p.textContent('#view h1'), hash = (p) => p.evaluate(() => location.hash.slice(1));
/* Wait until a page is on screen. */
const speaks = (p, l) => p.waitForFunction((x) => document.documentElement.lang === x && document.querySelector('.top [data-lang][aria-pressed="true"]').dataset.lang === x, l);
/* Choose another language: a button on a computer, a list on a phone. */
const talk = async (p, l) => { if (p.phone) await p.selectOption('.lang-m select', l); else await p.click(`.top [data-lang="${l}"]`); await speaks(p, l); };
const on = (p, id) => p.waitForFunction((x) => document.querySelector(`#view .page.p-${x}`), id);

/* ---------- every page ---------- */
const probe = (r) => {
  const v = document.querySelector('#view .page'), t = v.innerText, out = [], cut = (s) => s.replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!v.querySelector('h1') || !v.querySelector('h1').innerText.trim()) out.push('no title');
  const m = /\{\w+\}|undefined|\[object|\bNaN\b|`|\*\*|\]\(/.exec(t); if (m) out.push(`odd text: …${cut(t.slice(Math.max(0, m.index - 25), m.index + 35))}`);
  const wide = document.documentElement.scrollWidth - innerWidth; if (wide > 0) out.push(`${wide}px wider than the screen`);
  v.querySelectorAll('a[href^="#"]').forEach((a) => { const id = a.getAttribute('href').slice(1).split('/')[0]; if (HC.ORDER.indexOf(id) < 0) out.push(`link to nowhere: ${a.getAttribute('href')}`); });
  document.querySelectorAll('button, a, select, input:not([type=file])').forEach((b) => { if (!b.checkVisibility({ checkVisibilityCSS: true })) return; const n = b.innerText || b.getAttribute('aria-label') || b.getAttribute('title') || (b.labels && b.labels.length && b.labels[0].innerText) || (b.id && (document.querySelector(`label[for="${b.id}"]`) || {}).innerText); if (!n || !n.trim()) out.push(`no name: ${b.outerHTML.slice(0, 80)}`); });
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id), twice = ids.filter((x, i) => ids.indexOf(x) !== i); if (twice.length) out.push(`id used twice: ${twice}`);
  v.querySelectorAll('h1, h2, .btn, .chip, .card, td, .ex-f div, .seg button, .nums p, .hp-o button, .ui, .trail small, .pl-l button, .faq-list li').forEach((e) => { if (!e.checkVisibility({ checkVisibilityCSS: true })) return; const b = e.getBoundingClientRect(); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') out.push(`text cut off: ${cut(e.innerText)}`); if (b.right > innerWidth + 1 && !e.closest('.chips, .tbl')) out.push(`off the screen: ${cut(e.innerText)}`); });
  const part = r.split('/')[1]; if (part && !['task', 'videos', 'troubleshooting'].includes(r.split('/')[0]) && !v.querySelector('#' + CSS.escape(part))) out.push(`no part ${part}`);
  document.querySelectorAll('.nav-h, .nav-a, .tabs a, .tabs button, .chips a, .top .btn').forEach((e) => { if (e.checkVisibility({ checkVisibilityCSS: true }) && e.scrollWidth > e.clientWidth + 2) out.push(`menu text cut off: ${cut(e.innerText)}`); });
  return out;
};
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8')), PAGES = site.sections.flatMap((s) => s.pages);
const STEPS = ['setup', 'agent', 'rules', 'login', 'plan', 'scenario', 'files', 'identity', 'evidence', 'rating', 'submit'].map((s) => 'task/' + s);
const PARTS = ['accounts/money', 'questions/q-pause', 'run/rules', 'proof/show', 'proof/share', 'drivers/find', 'outcome/cases', 'not-available/q-neon', 'guidelines/cases', 'troubleshooting/neon-missing', 'videos/setup', 'comment/compare', 'compare/order'];
for (const l of LANGS) for (const phone of [false, true]) check(`pages: all in ${l} on a ${phone ? 'phone' : 'computer'}`, async () => {
  const p = await visit('home', { lang: l, phone, still: true }), found = [];
  for (const r of [...PAGES, ...STEPS, ...PARTS]) { await p.evaluate((x) => HC.go2(x), r); await p.waitForTimeout(25); for (const m of await p.evaluate(probe, r)) found.push(`${r}: ${m}`); }
  assert.equal(await p.evaluate(() => document.documentElement.lang), l); assert.deepEqual(found, []); await p.done();
}, 'once');
check('pages: every picture loads', async () => {
  const p = await visit('home', { still: true }), bad = [];
  for (const r of [...PAGES, ...STEPS]) { await p.evaluate((x) => HC.go2(x), r); bad.push(...await p.evaluate(async (x) => (await Promise.all([...document.querySelectorAll('#view img, #view video[poster]')].map(async (e) => { const s = e.poster || e.src, i = new Image(); i.src = s; try { await i.decode(); return ''; } catch (err) { return `${x}: ${s.slice(-40)}`; } }))).filter(Boolean), r)); }
  assert.deepEqual(bad, []); await p.done();
}, 'once');

/* ---------- languages and themes ---------- */
check('language: the browser’s own first, then the choice, and it stays', async () => {
  for (const [locale, l] of [['de-AT', 'de'], ['ko-KR', 'ko'], ['en-GB', 'en'], ['fr-FR', 'en']]) { const p = await visit('proof', { locale }); assert.equal(await p.evaluate(() => document.documentElement.lang), l, locale); await p.done(); }
  const p = await visit('compare', { lang: 'kr' }); assert.equal(await title(p), '어느 모델이 더 나았나요?');
  await p.evaluate(() => { scrollTo(0, 300); document.querySelector('.top [data-lang="de"]').click(); }); /* Playwright's own click would scroll */ await speaks(p, 'de'); assert.equal(await title(p), 'Welches Modell war besser?');
  assert.equal(await hash(p), 'compare'); assert.ok(Math.abs(await p.evaluate(() => scrollY) - 300) < 5, 'the page stays where it was'); assert.match(p.url(), /lang=de/);
  await p.goto(base + '#compare'); await p.reload(); assert.equal(await title(p), 'Welches Modell war besser?'); await p.done();
  const q = await visit('home', { phone: true }); await q.selectOption('.lang-m select', 'ko'); await speaks(q, 'ko'); assert.match(await title(q), /Honeycomb 작업/); await q.done();
}, 'once');
check('theme: follows the device, then the button, and it stays', async () => {
  const p = await visit('home', { dark: true }), bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor), dark = await bg();
  await p.click('#theme'); await p.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'light'); assert.notEqual(await bg(), dark); await p.reload(); assert.notEqual(await bg(), dark); await p.done();
});

/* ---------- finding one's way ---------- */
check('menu: a section opens its first page, and only the one you’re in unfolds', async () => {
  const p = await visit('home'); await p.click('.rail .nav-s[data-sec="rate"] .nav-h'); await on(p, 'compare');
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.rail .here')].map((s) => s.dataset.sec)), ['rate']); await p.click('.rail [data-page="drivers"]'); await on(p, 'drivers'); assert.equal(await title(p), 'What was the main problem?');
  assert.equal(await p.title(), 'What was the main problem? · Honeycomb Hub'); assert.equal(await p.evaluate(() => document.activeElement.tagName), 'H1'); await p.done();
}, 'computer');
check('Back returns to the same spot; a link starts at the top', async () => {
  const p = await visit('guidelines'); await p.evaluate(() => scrollTo(0, 1500)); await p.waitForTimeout(120); if (p.phone) await p.evaluate(() => document.querySelector('.chips a[href="#glossary"]').click()); else await p.click('.rail [data-page="glossary"]'); await on(p, 'glossary'); assert.equal(await p.evaluate(() => scrollY), 0);
  await p.goBack(); await on(p, 'guidelines'); assert.ok(Math.abs(await p.evaluate(() => scrollY) - 1500) < 5); await p.done();
});
check('an address that doesn’t exist opens Home', async () => { const p = await visit('nothing-here/at-all'); assert.match(await title(p), /one clear step/); await p.done(); });
check('phone: the bar and the menu', async () => {
  const p = await visit('home', { still: true }); await p.click('.tabs [data-tab="menu"]'); await p.click('.sheet [data-sec="quality"] [data-fold]'); assert.equal(await p.getAttribute('.sheet [data-sec="quality"] [data-fold]', 'aria-expanded'), 'true');
  await p.click('.sheet [data-page="examples"]'); await on(p, 'examples'); assert.equal(await p.isVisible('.sheet'), false); assert.equal(await p.getAttribute('.tabs [data-tab="menu"]', 'aria-current'), 'true');
  await p.click('.chips a:has-text("Common mistakes")'); await on(p, 'mistakes'); await p.click('.tabs [data-faq]'); await p.waitForSelector('.faq input'); assert.equal(await p.evaluate(() => document.activeElement.type), 'search'); await p.done();
}, 'phone');
check('search box: answers first, then the rest, with the keyboard', async () => {
  const p = await visit('home'); await p.keyboard.press('/'); await p.keyboard.type('share lnik'); await p.waitForSelector('.find-r a'); assert.match(await p.textContent('.find-r a'), /How do I get the share link/);
  await p.keyboard.press('Enter'); await on(p, 'troubleshooting'); assert.equal(await hash(p), 'troubleshooting/share-link'); assert.match(await p.textContent('.faq-a h3'), /share link/);
  await p.keyboard.press('/'); await p.keyboard.type('glossary'); await p.keyboard.press('Enter'); await on(p, 'glossary');
  await p.fill('#q', 'zzzqqq'); assert.match(await p.textContent('.find-r'), /Nothing found/); await p.keyboard.press('Escape'); assert.equal(await p.isVisible('.find-r'), false); await p.done();
  const k = await visit('home', { lang: 'ko' }); await k.fill('#q', '공유버튼 없음'); await k.waitForSelector('.find-r a'); assert.match(await k.textContent('.find-r a'), /Share 버튼이 없어요/);
  /* Enter while a syllable is still being typed must not open anything. */
  await k.evaluate(() => { document.querySelector('#q').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })); }); assert.equal(await hash(k), 'home'); await k.done();
});

/* ---------- self-help ---------- */
check('self-help window: Ctrl+F on any page, again for the browser’s own search', async () => {
  const p = await visit('proof'); await p.keyboard.press('Control+f'); await p.waitForSelector('dialog.spot[open]'); await p.keyboard.type('model is stuk'); assert.match(await p.textContent('.spot .faq-a h3'), /stuck/);
  await p.keyboard.press('ArrowDown'); assert.equal(await p.getAttribute('.spot .faq-list li:nth-child(2)', 'aria-selected'), 'true'); await p.keyboard.press('Control+f'); assert.equal(await p.isVisible('dialog.spot'), false);
  await p.click('.top-help'); await p.fill('.spot input', 'neon locked'); await p.click('.spot .faq-a .btn.pri'); await on(p, 'not-available'); assert.equal(await p.isVisible('dialog.spot'), false); await p.waitForFunction(() => document.querySelector('#q-neon').open);
  await p.keyboard.press('?'); await p.waitForSelector('dialog.spot[open]'); await p.keyboard.press('Escape'); assert.equal(await p.isVisible('dialog.spot'), false); await p.done();
}, 'computer'); /* on a phone it's in the bar at the bottom: see there */
check('self-help page: topics, examples, more, and a link to one answer', async () => {
  const p = await visit('troubleshooting'), n = () => p.evaluate(() => document.querySelectorAll('.faq-list li').length); assert.equal(await n(), 7);
  await p.click('.faq [data-topic="rate"]'); assert.ok(await n() >= 7); await p.click('.faq-m'); assert.ok(await n() > 7); await p.click('.faq [data-topic="rate"]'); await p.click('.faq [data-try]'); assert.equal(await p.isVisible('.faq-a'), true);
  await p.click('.faq-list li'); assert.match(await hash(p), /^troubleshooting\/[\w-]+$/); await p.fill('.faq input', 'zzzqqq'); assert.equal(await p.isVisible('.faq-none'), true); await p.done();
  const q = await visit('troubleshooting/no-share', { lang: 'de' }); assert.match(await q.textContent('.faq-a h3'), /keinen Share-Button/); await q.done();
});

/* ---------- the task ---------- */
check('the task: ten steps, buttons and arrow keys, two models or three', async () => {
  const p = await visit('task'), step = () => p.textContent('.st-n'); assert.equal(await step(), 'Step 1 of 10'); for (let i = 0; i < 9; i++) await p.click('.st-nav .pri'); assert.equal(await step(), 'Step 10 of 10'); assert.equal(await hash(p), 'task/submit');
  await p.click('.st-nav [data-fresh]'); assert.equal(await step(), 'Step 1 of 10'); assert.equal(await p.evaluate(() => document.querySelectorAll('.trail .seen').length), 0); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowLeft'); assert.equal(await hash(p), 'task/rules');
  await p.click('.trail [data-go="4"]'); assert.equal(await p.textContent('.st-h h2'), 'Read the scenario, then chat'); await p.click('#view [data-type="three"]'); assert.equal(await p.textContent('.st-h h2'), 'Read the scenario, then chat'); assert.equal(await p.getAttribute('#view [data-type="three"]', 'aria-pressed'), 'true');
  await p.click('.sc-f[data-f="prompt"]'); assert.match(await p.textContent('.sc-x'), /first message/); await p.click('.sc-f[data-f="prompt"]'); assert.equal(await p.$('.sc-x'), null); await p.done();
  const q = await visit('task/setup', { lang: 'de' }); assert.equal(await q.evaluate(() => HC.type()), 'two'); await q.evaluate(() => HC.go2('task/agent')); await q.waitForFunction(() => HC.type() === 'three'); assert.match(await q.textContent('.st-h h2'), /Agent/); await q.reload(); assert.match(await q.textContent('.st-h h2'), /Agent/); await q.done();
});
check('the task: a clip opens in place of the picture and plays with subtitles', async () => {
  const p = await visit('task/identity', { lang: 'ko' }); await p.click('[data-watch="selection"]'); await p.waitForFunction(() => { const v = document.querySelector('.st-p video'); return v && v.currentTime > 0.2; }, null, { timeout: 8000 }); assert.equal(await p.isVisible('.m-pic'), false); assert.match(await p.textContent('.vcap'), /[가-힣]/);
  await p.click('[data-watch="conversation"]'); await p.waitForFunction(() => { const v = document.querySelector('.vid[data-clip="conversation"] video'); return v && v.currentTime > 0.2; }, null, { timeout: 8000 }); assert.equal(await p.evaluate(() => document.querySelector('.vid[data-clip="selection"] video').paused), true);
  await p.click('[data-watch="conversation"]'); assert.equal(await p.isVisible('.m-pic'), true); await p.click('.shot'); await p.waitForSelector('dialog.zoom[open]'); await p.keyboard.press('Escape'); await p.done();
});
check('helpers: every path of all three ends with an answer', async () => {
  for (const id of ['run', 'outcome', 'drivers']) {
    const p = await visit(id, { still: true }); let ends = 0;
    const walk = async (way) => { await p.evaluate((w) => { const b = document.querySelector('.helper [data-again]'); if (!b.hidden) b.click(); w.forEach((i) => document.querySelector(`.helper [data-opt="${i}"]`).click()); }, way); const n = await p.evaluate(() => (document.querySelector('.hp-r') ? (document.querySelector('.hp-v > b').innerText.trim() ? -1 : -2) : document.querySelectorAll('.hp-o button').length)); assert.notEqual(n, -2); if (n === -1) { ends++; return; } assert.ok(n >= 2 && way.length < 7); for (let i = 0; i < n; i++) await walk([...way, i]); };
    await walk([]); assert.ok(ends >= 4, `${id}: ${ends}`); await p.done();
  }
});

/* ---------- the tools ---------- */
check('rating check: from empty to "no contradictions", and no promise', async () => {
  const p = await visit('rating-check'); assert.match(await p.textContent('.rc-v'), /Fill in/); await p.selectOption('#rc-pref', '3'); await p.selectOption('#rc-outcome', 'Goal met well'); await p.selectOption('#rc-primary', 'none'); assert.match(await p.textContent('.rc-o'), /A tie is not a win/);
  await p.selectOption('#rc-pref', '1'); await p.fill('#rc-comment', 'Task compared both products with correct prices and gave a file that opened. GPT_ShoppingResearch listed one product for the wrong country.'); assert.match(await p.textContent('.rc-v'), /No contradictions found/); assert.match(await p.textContent('.rc-v'), /no guarantee/); assert.doesNotMatch(await p.textContent('.rc-o'), /You can submit/);
  await p.click('#view [data-type="three"]'); assert.equal(await p.locator('#rc-r0').count(), 1); await p.selectOption('#rc-r0', 'Dots'); await p.selectOption('#rc-r1', 'Dots'); assert.match(await p.textContent('.rc-o'), /Dots has two ranks/); await p.reload(); assert.equal(await p.inputValue('#rc-r0'), 'Dots'); await p.click('[data-clear]'); assert.equal(await p.inputValue('#rc-r0'), ''); await p.done();
});
check('rating check: a warning is a state of its own, in every language', async () => {
  for (const [l, head, count, miss, fine] of [['en', 'Look at this again', 'To check: 1', 'GPT answered on the second attempt and gave the right total. Task never came back with an answer.', 'GPT answered at once and gave the right total. Task made no progress for 7 minutes and stayed stuck.'], ['de', 'Sieh dir das noch einmal an', 'Zu prüfen: 1', 'Task hat z. B. nach dem zweiten Versuch gar nichts geliefert. GPT lieferte die richtige Summe.', 'Task hing z. B. beim zweiten Versuch 7 Minuten lang. GPT lieferte sofort die richtige Summe.'], ['ko', '한 번 더 확인하세요', '확인할 곳: 1개', 'GPT는 두 번째 시도에서 올바른 합계를 알려 주었습니다. Task는 끝까지 아무런 결과도 내놓지 못했습니다.', 'GPT는 바로 올바른 합계를 알려 주었습니다. Task는 7분 동안 멈춰 있었고 끝까지 결과를 내놓지 못했습니다.']]) {
    const p = await visit('rating-check', { lang: l }), box = () => p.evaluate(() => { const b = document.querySelector('.rc-o'); return [b.className, b.querySelector('.rc-v > div > b').textContent, b.querySelector('.rc-v small').textContent]; });
    await p.selectOption('#rc-pref', '5'); await p.selectOption('#rc-outcome', 'Failed'); await p.selectOption('#rc-primary', 'Latency / slow response'); await p.fill('#rc-comment', miss);
    assert.deepEqual(await box(), ['rc-o review', head, count], l); assert.equal(await p.locator('.rc-l .warn').count(), 1, l); assert.equal(await p.isVisible('.rc-o a[href="#checklist"]'), true); assert.match(await p.textContent('.rc-c'), /: 2 /, `${l}: two sentences`);
    const color = () => p.evaluate(() => getComputedStyle(document.querySelector('.rc-o')).backgroundColor), review = await color(); await p.fill('#rc-comment', fine); assert.equal((await box())[0], 'rc-o good', l); assert.notEqual(await color(), review, 'it looks different, too'); await p.done();
  }
});
check('Gemini Agent: a page of its own, one click from where it matters', async () => {
  for (const [l, title, open] of [['en', 'How to open Gemini Agent', /gemini\.google\.com.*main.*Demo Account Login.*first entry.*Agent.*selected.*selection screenshot/s], ['de', 'So öffnest du Gemini Agent', /gemini\.google\.com.*Hauptkonto.*Demo Account Login.*erste Eintrag.*Agent.*ausgewählt.*Screenshot der Auswahl/s], ['ko', 'Gemini Agent 여는 방법', /gemini\.google\.com.*Demo Account Login.*기본\(main\).*첫 번째 항목.*선택되었는지.*선택 화면 스크린샷/s]]) {
    const p = await visit('task/agent', { lang: l }), links = () => p.evaluate(() => [...document.querySelectorAll('#view a[href^="#gemini-agent"]')].length); assert.match(await p.textContent('.st-h h2'), /Gemini Agent/); assert.ok(await links() >= 1, l);
    await p.evaluate(() => document.querySelector('.st-card a[href="#gemini-agent"], .stepper a[href="#gemini-agent"]').click()); await on(p, 'gemini-agent'); assert.equal(await p.textContent('#view h1'), title); assert.equal(await p.locator('#steps .nums > li').count(), 6); assert.match(await p.textContent('#steps'), open, l); assert.equal(await p.locator('.gem.is-agent').count(), 1);
    for (const id of ['proof', 'glossary', 'not-available', 'wrong-setup', 'updates']) { await p.evaluate((x) => HC.go2(x), id); await on(p, id); assert.ok(await links() >= 1, `${l} ${id}`); }
    await p.evaluate(() => HC.go2('home')); await on(p, 'home'); assert.match(await p.textContent('[data-pick="three"]'), /Gemini Agent/); assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.hero-art .hv-name.n3')].map((x) => [...x.querySelectorAll('tspan')].map((t) => t.textContent).join(' ') || x.textContent)), ['Gemini Agent', 'Dots', 'Muse']); await p.done();
  }
});
/* Everything the page holds, seen or not: closed parts, lists to choose from, names for screen readers. Not the packed data, where
   the old name may stay as a search word. */
const OLD = /mono\s?-?thread|모노\s?스레드/i, held = () => { const b = document.body.cloneNode(true); b.querySelectorAll('script, style').forEach((x) => x.remove()); return document.title + b.outerHTML; };
for (const l of LANGS) check(`pages: the old name of Gemini Agent is on none of them, in ${l}`, async () => {
  const p = await visit('home', { lang: l, phone: false, still: true }), found = [];
  for (const type of ['two', 'three']) {
    let seen = 0;
    for (const r of [...PAGES, ...STEPS, ...PARTS, ...site.clips.map((c) => 'videos/' + c)]) {
      await p.evaluate(([x, t]) => { HC.state.pref.type = t; HC.go2('home'); HC.go2(x); }, [r, type]); await on(p, r.split('/')[0]); await p.waitForTimeout(15); /* a step that only one kind of task has switches the kind */
      const t = await p.evaluate(held), m = OLD.exec(t); if (m) found.push(`${type} ${r}: ${t.slice(Math.max(0, m.index - 40), m.index + 30)}`); if (await p.evaluate(() => HC.type()) === type) seen++;
    }
    assert.ok(seen > 40, `${type}: ${seen}`);
  }
  assert.deepEqual(found, []); await p.done();
}, 'once');
check('search: the old name still leads to Gemini Agent, without showing up', async () => {
  for (const [l, q, a] of [['en', 'monothread', /What is Gemini Agent\?/], ['de', 'monothread', /Was ist Gemini Agent\?/], ['ko', '모노스레드', /Gemini Agent가 무엇인가요\?/]]) {
    const p = await visit('home', { lang: l }); await p.fill('#q', q); await p.waitForSelector('.find-r a'); const t = await p.textContent('.find-r'); assert.match(t, a, l); assert.doesNotMatch(t, OLD, l); await p.done();
  }
});
check('rating check: Gemini Agent in the list and in the field names; earlier ratings and comments with the old name count', async () => {
  const p = await visit('rating-check'); await p.click('#view [data-type="three"]'); assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#rc-r0 option')].map((o) => o.textContent).slice(1)), ['Gemini Agent', 'Dots', 'Muse']); assert.match(await p.textContent('.rc-f'), /Gemini Agent Outcome.*Gemini Agent Primary Driver.*None \(Gemini Agent won cleanly\).*Gemini Agent Secondary Driver/s);
  await p.selectOption('#rc-r0', 'Dots'); await p.selectOption('#rc-r1', 'Gemini Agent'); await p.selectOption('#rc-r2', 'Muse'); await p.selectOption('#rc-outcome', 'Partially met'); await p.selectOption('#rc-primary', 'Local factuality & sources');
  for (const n of ['Gemini Agent', 'Monothread']) { await p.fill('#rc-comment', `Dots had the right price and a file that opened. ${n} named an old price, and Muse left out one of the requests.`); assert.equal(await p.getAttribute('.rc-o', 'class'), 'rc-o good', n); }
  await p.fill('#rc-comment', 'Dots had the right price and a file that opened. The other one named an old price, and Muse left out a request.'); assert.equal(await p.getAttribute('.rc-o', 'class'), 'rc-o review'); assert.match(await p.textContent('.rc-l .warn'), /Gemini Agent/); await p.selectOption('#rc-r0', 'Gemini Agent'); assert.match(await p.textContent('.rc-o'), /Gemini Agent has two ranks/);
  await p.evaluate(() => { HC.state.rating.three = { ranks: ['Muse', 'Monothread', 'Dots'], outcome: 'Failed' }; HC.save(true); }); await p.reload(); await p.waitForSelector('#rc-r1'); assert.deepEqual(await p.evaluate(() => [0, 1, 2].map((i) => document.querySelector('#rc-r' + i).value)), ['Muse', 'Gemini Agent', 'Dots']); assert.match(await p.textContent('.rc-l'), /Each model has its own rank/); await p.done();
});
check('QM team: who is there when, with a link to each one', async () => {
  for (const [l, andy, jake, open, noHol] of [['en', '7:00 AM to 3:00 PM', '8:00 AM to 11:00 AM and 8:00 PM to 11:00 PM', 'Not posted yet', 'Mon to Fri, not on holidays'], ['de', '07:00 bis 15:00', '08:00 bis 11:00 und 20:00 bis 23:00', 'Noch nicht bekannt', 'Mo bis Fr, nicht an Feiertagen'], ['ko', '07:00~15:00', '08:00~11:00, 20:00~23:00', '아직 공지되지 않음', '월~금, 공휴일 제외']]) {
    const p = await visit('help/qms', { lang: l }), rows = await p.evaluate(() => [...document.querySelectorAll('#qms tbody tr')].map((r) => { const a = r.querySelector('a'); return [a.getAttribute('href'), a.firstChild.textContent, r.children[1].textContent, r.children[2].textContent.replace(/\u00a0/g, ' ')]; })); assert.equal(rows.length, 8);
    assert.deepEqual(rows[0], ['https://community.outlier.ai/u/Andy.D-QM', '@Andy.D-QM', noHol, andy], l); assert.equal(rows[4][3], jake); assert.deepEqual([rows[5][1], rows[5][3]], ['@Jayanth_Peddi_QM', open]); await p.done();
  }
  const q = await visit('community'); await q.click('#view a[href="#help/qms"]'); await on(q, 'help'); await q.fill('#q', 'jake.ruiz'); await q.waitForSelector('.find-r a'); assert.match(await q.textContent('.find-r'), /QM team: working hours/); await q.done();
});
check('drivers: type what went wrong', async () => { const p = await visit('drivers/find', { lang: 'de' }); await p.fill('.finder input', 'datei öffnet nicht'); assert.match(await p.textContent('.fd-l li'), /Deliverable & mobile UX/); await p.fill('.finder input', 'zzzqqq'); assert.match(await p.textContent('.fd-l'), /Nichts gefunden/); await p.fill('.finder input', ''); assert.equal(await p.evaluate(() => document.querySelectorAll('.fd-l li').length), 6); await p.done(); });
check('checklists: ticks stay, and the last one lights up the end', async () => {
  const p = await visit('checklist'); assert.equal(await p.isVisible('.fin'), false); const n = await p.locator('.cks label').count(); assert.equal(n, 12); for (let i = 0; i < n; i++) await p.locator('.cks label').nth(i).click({ position: { x: 12, y: 20 } });
  assert.equal(await p.isVisible('.fin'), true); assert.match(await p.textContent('[data-count]'), /12 of 12/); await p.reload(); assert.equal(await p.isVisible('.fin'), true); await p.click('[data-untick]'); assert.equal(await p.isVisible('.fin'), false); await p.done();
});
check('onboarding: six steps, and "New here?" goes when they’re read', async () => {
  const p = await visit('onboarding'); assert.equal(await p.locator('.rail .nav-h em').count(), 1); await p.click('#view .btn.pri'); for (const id of ['dashboard', 'community', 'war-room', 'accounts', 'questions']) { await on(p, id); await p.click('.st-nav.ob .btn.pri'); } await on(p, 'first-task'); assert.equal(await p.locator('.rail .nav-h em').count(), 0);
  await p.click('.fin .btn'); await on(p, 'start'); await p.click(p.phone ? '.tabs [data-tab="home"]' : '.rail [data-page="home"]'); await on(p, 'home'); assert.equal(await p.locator('.obh').count(), 0); await p.done();
});
check('videos: one after another', async () => {
  const p = await visit('videos'); await p.click('[data-play]'); await p.waitForFunction(() => document.querySelector('.pl-v video').currentTime > 0.2, null, { timeout: 8000 }); assert.ok((await p.textContent('.vcap')).trim());
  await p.evaluate(() => { const v = document.querySelector('.pl-v video'); v.currentTime = v.duration - 0.2; }); await p.waitForFunction(() => document.querySelector('.pl-l [aria-current]').dataset.clipAt === '1' && document.querySelector('.pl-v video').currentTime > 0.1, null, { timeout: 9000 }); await p.click('.pl-l [data-clip-at="9"]'); assert.match(await p.textContent('.pl-n'), /Clip 10 of 10/); await p.done();
});
check('feedback: what is sent, and what happens when it can’t be', async () => {
  const p = await visit('proof', { lang: 'ko', form: 'ok' }); await p.evaluate(() => HC.go2('feedback')); await p.waitForSelector('.fb'); assert.equal(await p.inputValue('#fb-page'), 'proof'); await p.click('[data-kind="2"]'); await p.click('[data-rate="4"]'); await p.fill('#fb-text', '예시가 더 필요해요. me@example.org 로 연락 주세요'); assert.match(await p.textContent('.fb'), /팀의 Google 설문지/); await p.click('.fb [type="submit"]'); await p.waitForSelector('.fb-ok:not([hidden])'); assert.match(await p.textContent('.fb-ok'), /도착했는지는 허브에서 확인할 수 없습니다/);
  const payload = (data) => new URLSearchParams(data).get(mock.field).split('|');
  const device = p.phone ? 'phone' : 'desktop';
  assert.equal(p.sent.length, 1);
  assert.deepEqual(payload(p.sent[0]), ['HC1', 'web', 'ko', 'form', 'task', 'proof', 'Something is missing', '4', device, '예시가 더 필요해요. [email] 로 연락 주세요']);
  await p.evaluate(() => HC.go2('proof')); await p.click('[data-hf="helpful"]'); await p.waitForFunction(() => /고맙습니다/.test(document.querySelector('.hf').innerText));
  assert.deepEqual(payload(p.sent[1]), ['HC1', 'web', 'ko', 'page', 'task', 'proof', '', 'helpful', device, '']);
  await p.evaluate(() => HC.go2('run')); await p.click('[data-hf="not helpful"]'); await p.fill('#hf-t', 'Too short ｜ add more'); await p.click('.hf [type="submit"]');
  await p.waitForFunction(() => /고맙습니다/.test(document.querySelector('.hf').innerText));
  assert.deepEqual(payload(p.sent[2]), ['HC1', 'web', 'ko', 'page', 'task', 'run', '', 'not-helpful', device, '']);
  assert.deepEqual(payload(p.sent[3]), ['HC1', 'web', 'ko', 'page', 'task', 'run', '', '', device, 'Too short ¦ add more']);
  await p.done();
  const q = await visit('feedback', { form: 'fail' }); await q.click('.fb [type="submit"]'); assert.equal(q.sent.length, 0); await q.fill('#fb-text', 'Keep these words'); await q.click('.fb [type="submit"]'); await q.waitForSelector('.fb-s:not([hidden])'); assert.match(await q.textContent('.fb-s'), /still here/); assert.equal(await q.inputValue('#fb-text'), 'Keep these words'); await talk(q, 'de'); assert.equal(await q.inputValue('#fb-text'), 'Keep these words'); await q.done();
});
/* The parts, not the smaller copy. The recording used here is so small that a smaller copy isn't offered: then there is nothing to choose. */
const parts = async (p) => { if (await p.locator('[data-vs="mode:same"]').count()) await p.click('[data-vs="mode:same"]'); await p.waitForSelector('.vs-part'); };
check('video splitter: a small file fits, a big one becomes parts with clear names', async () => {
  const p = await visit('splitter'), media = path.join(__dirname, 'media/phone.mp4'); await p.setInputFiles('[data-vs-file]', media); await p.waitForSelector('.vs-fits'); assert.match(await p.textContent('.vs-fits'), /already fits/); await p.click('[data-vs="other"]');
  await p.evaluate(() => { HC.splitter.limit = 90000; }); await p.setInputFiles('[data-vs-file]', media); await p.waitForSelector('#vs-model:not([hidden])'); await p.click('[data-vs="model:task"]'); await parts(p); const names = await p.$$eval('.vs-part code', (c) => c.map((x) => x.textContent)); assert.ok(names.length >= 2); assert.equal(names[0], 'task_recording_part1.mp4');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.vs-part [download]')]); assert.equal(dl.suggestedFilename(), 'task_recording_part1.mp4'); await p.waitForSelector('.vs-part.saved'); await talk(p, 'de'); assert.match(await p.textContent('.vs-part'), /Teil 1/); await p.click('#vs-model [data-type="three"]'); assert.match(await p.textContent('.vs-models'), /Gemini Agent/); await p.done();
  const q = await visit('splitter', { lang: 'ko' }); await q.setInputFiles('[data-vs-file]', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not a video') }); await q.waitForSelector('.note.no'); assert.match(await q.textContent('.note.no'), /MP4/); await q.done();
});
const PHONE = path.join(__dirname, 'media/phone.mp4'), part = (p) => p.evaluate(() => [...document.querySelectorAll('.vs-part')].map((x) => ({ name: x.querySelector('code').textContent, saved: x.classList.contains('saved'), at: (x.querySelector('[download]') || {}).href })));
/* limit: the upload limit in bytes. small: the recording used here is too small to be worth shrinking, so the smaller copy is pretended. folder: a folder on a slow disk; nothing is written until letGo(). */
const splitter = async (o) => {
  const p = await visit(o.url ? '' : 'splitter', o); await p.evaluate(({ limit, small, folder }) => {
    HC.splitter.limit = limit; window.files = []; window.slow = Promise.resolve();
    if (small) { HC.mp4.able = async () => ({ ok: true, bytes: 80000 }); HC.mp4.shrink = async (m) => m; window.Worker = function () { throw new Error('in the page, please'); }; }
    const dir = () => ({ getDirectoryHandle: async (n, x) => { if (!x || !x.create) throw new DOMException('', 'NotFoundError'); return dir(); }, getFileHandle: async (n) => ({ createWritable: async () => new WritableStream({ write: () => { if (!window.files.includes(n)) window.files.push(n); return window.slow; } }) }) });
    if (folder) { window.showDirectoryPicker = async () => dir(); window.hold = () => { window.slow = new Promise((ok) => { window.letGo = ok; }); }; }
  }, o); await p.setInputFiles('[data-vs-file]', PHONE); await p.waitForSelector('#vs-model:not([hidden])'); return p;
};
check('video splitter: over the limit by a little, the exact copy is offered, and it is the one to upload', async () => {
  assert.equal(fs.statSync(PHONE).size, 158960); const p = await splitter({ limit: 158866 }); await p.click('[data-vs="model:task"]'); await p.waitForSelector('.vs-part');
  assert.deepEqual((await part(p)).map((x) => x.name), ['task_recording.mp4']); assert.match(await p.textContent('.vs-verdict'), /over the limit.*exact copy.*one file/); assert.match(await p.textContent('.vs-foot'), /Checked: nothing is missing/); assert.match(await p.textContent('#vs-upload'), /add the file you saved here/);
  for (const [l, never] of [['de', /so hoch, wie|lade sie so/i], ['ko', /그대로 올리/], ['en', /as it is|already fits/i]]) { await talk(p, l); assert.equal(await p.isVisible('.vs-part [download]'), true, l); assert.equal(await p.isVisible('#vs-upload'), true, l); assert.doesNotMatch(await p.evaluate(() => ['vs-rec', 'vs-save', 'vs-upload'].map((i) => document.getElementById(i).innerText).join(' ')), never, l); }
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.vs-part [download]')]); assert.equal(dl.suggestedFilename(), 'task_recording.mp4'); assert.equal(fs.statSync(await dl.path()).size, 158772); await p.waitForSelector('.vs-part.saved');
  /* another model: the same file, not made again, under its own name and not saved yet */
  const [was] = await part(p); await p.click('[data-vs="model:gpt"]'); assert.deepEqual(await part(p), [{ name: 'gpt_recording.mp4', saved: false, at: was.at }]); await p.done();
});
check('video splitter: the task type changes on Home, and the model is asked for again', async () => {
  const p = await splitter({ limit: 158866 }); await p.click('[data-vs="model:gpt"]'); await Promise.all([p.waitForEvent('download'), p.click('.vs-part [download]')]); await p.waitForSelector('.vs-part.saved'); const [was] = await part(p);
  await p.evaluate(() => HC.go2('home')); await on(p, 'home'); await p.click('[data-pick="three"]'); await on(p, 'task'); await p.evaluate(() => HC.go2('splitter')); await on(p, 'splitter');
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.vs-models button')].map((b) => [b.textContent.trim(), b.getAttribute('aria-pressed')])), [['Gemini Agent', 'false'], ['Dots', 'false'], ['Muse', 'false']]); assert.equal(await p.isVisible('#vs-save'), false); assert.equal(await p.isVisible('#vs-upload'), false);
  await p.click('[data-vs="model:dots"]'); assert.deepEqual(await part(p), [{ name: 'dots_recording.mp4', saved: false, at: was.at }]); await p.done();
});
check('video splitter: a new model clears what was saved, in the smaller copy and in the parts', async () => {
  const p = await splitter({ limit: 90000, small: true, folder: true }), all = async () => { await p.click('[data-vs="all"]'); await p.waitForFunction(() => document.querySelectorAll('.vs-part:not(.saved)').length === 0 && !document.querySelector('#vs-saved').hidden); assert.match(await p.textContent('#vs-saved'), /task_recording/); };
  /* Does the browser ask before the page is left? Only while the smaller copy was never saved, under any name. */
  const asks = () => p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
  await p.click('[data-vs="model:task"]'); await p.click('[data-vs="shrink"]'); await p.waitForSelector('.vs-part'); assert.equal(await asks(), true, 'not saved at all yet'); await all(); const small = await part(p); await p.click('[data-vs="mode:same"]'); await all(); const same = await part(p); assert.ok(small.length > 1 && same.length > 1);
  await p.click('[data-vs="model:gpt"]');
  for (const [mode, was] of [['same', same], ['small', small]]) { if (await p.getAttribute(`[data-vs="mode:${mode}"]`, 'aria-pressed') !== 'true') await p.click(`[data-vs="mode:${mode}"]`); assert.deepEqual(await part(p), was.map((x) => ({ name: x.name.replace('task_', 'gpt_'), saved: false, at: x.at })), mode); assert.equal(await p.isVisible('#vs-saved'), false, mode); assert.equal(await p.isVisible('[data-vs="all"]'), true, mode); }
  assert.equal(await asks(), false); await p.done();
});
check('video splitter: a slow save never marks another model as saved', async () => {
  const p = await splitter({ limit: 90000, folder: true }); await p.click('[data-vs="model:task"]'); await parts(p); const n = (await part(p)).length; await p.evaluate(() => window.hold()); await p.click('[data-vs="all"]'); await p.waitForFunction(() => window.files.length === 1);
  await p.click('#vs-model [data-type="three"]'); await p.evaluate(() => window.letGo()); await p.waitForFunction((k) => window.files.length === k, n); await p.waitForTimeout(250); assert.ok((await p.evaluate(() => window.files)).every((x) => x.startsWith('task_')));
  await p.click('[data-vs="model:muse"]'); const now = await part(p); assert.equal(now.length, n); assert.ok(now.every((x) => !x.saved && x.name.startsWith('muse_'))); assert.equal(await p.isVisible('#vs-saved'), false); await p.done();
  /* the same in the Claude preview, where Claude asks first and then saves */
  const q = await splitter({ url: base + 'claude/index.html#splitter', limit: 158866 }); await q.evaluate(() => { window.claude = { use: async () => ({ save: (x) => new Promise((ok) => { window.asked = x.filename; window.yes = ok; }) }) }; }); await q.click('[data-vs="model:task"]'); await q.click('.vs-part [data-vs="save:0"]'); await q.waitForFunction(() => window.asked === 'task_recording.mp4');
  await q.click('#vs-model [data-type="three"]'); await q.evaluate(() => window.yes()); await q.waitForTimeout(250); await q.click('[data-vs="model:dots"]'); assert.equal((await part(q))[0].saved, false); await q.click('.vs-part [data-vs="save:0"]'); await q.waitForFunction(() => window.asked === 'dots_recording.mp4'); await q.evaluate(() => window.yes()); await q.waitForSelector('.vs-part.saved'); await q.done();
});

/* ---------- the walkthrough ---------- */
check('clips: under the ones with another model it says that this is only for the demo', async () => {
  const p = await visit('task/setup', { lang: 'de' }); await p.click('[data-watch="setup"]'); await p.waitForSelector('.vid[data-clip="setup"] figcaption'); assert.match(await p.textContent('.vid[data-clip="setup"] figcaption'), /Nur für diese Demo.*nie.*erlaubter Ersatz/); await p.evaluate(() => HC.go2('task/identity')); await p.waitForSelector('[data-watch="selection"]'); await p.click('[data-watch="selection"]'); assert.match(await p.textContent('.vid[data-clip="selection"] figcaption'), /Nur für diese Demo/); await p.done();
  const q = await visit('videos/setup'); assert.match(await q.textContent('.pl-v figcaption'), /never an allowed substitute/); assert.match(await q.textContent('.note'), /only for the demo/); await q.done();
});
check('the drawn conversation shows Neon and Task on', async () => {
  const p = await visit('home'); assert.deepEqual(await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = HC.mock('chat', {}); return [d.querySelector('.gm-model').textContent.trim(), [...d.querySelectorAll('.gm-mode .on')].map((x) => x.textContent.trim())]; }), ['Neon', ['Task']]); await p.done();
}, 'once');

/* ---------- the other two versions ---------- */
check('one-file version: opened from a folder, with pictures and videos', async () => {
  const p = await visit('', { url: 'file://' + path.join(DIST, 'honeycomb-hub.html') + '?lang=de#videos' }); await p.click('[data-play]'); await p.waitForFunction(() => document.querySelector('.pl-v video').currentTime > 0.2, null, { timeout: 15000 }); await p.evaluate(() => HC.go2('task/identity')); await p.waitForFunction(() => { const i = document.querySelector('.shot img'); return i && i.complete && i.naturalWidth > 500; }); await p.done();
});
check('Claude preview: feedback makes no request, online or offline, and the vote is hidden', async () => {
  const p = await visit('', { url: base + 'claude/index.html#proof' }); assert.equal(await p.locator('.hf').count(), 0); await p.evaluate(() => HC.go2('videos')); await p.click('[data-play]'); await p.waitForFunction(() => document.querySelector('.pl-v video').currentTime > 0.2, null, { timeout: 8000 });
  /* Not one request, not even one that gets stopped on its way: neither tried by the page nor seen by the browser. */
  await p.evaluate(() => { window.tried = []; const f = window.fetch; window.fetch = (...a) => { window.tried.push(String(a[0])); return f(...a); }; navigator.sendBeacon = (u) => { window.tried.push(String(u)); return true; }; const o = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (...a) { window.tried.push(String(a[1])); return o.apply(this, a); }; HC.go2('feedback'); }); await p.waitForSelector('.fb');
  for (const offline of [false, true]) { await p.context().setOffline(offline); assert.equal(await p.evaluate(() => navigator.onLine), !offline); await p.fill('#fb-text', `Hello ${offline}`); await p.click('.fb [type="submit"]'); await p.waitForSelector('.fb-s:not([hidden])'); assert.match(await p.textContent('.fb-s'), /preview never sends anything/); assert.equal(await p.inputValue('#fb-text'), `Hello ${offline}`); }
  await p.waitForTimeout(150); assert.deepEqual(await p.evaluate(() => window.tried), []); assert.deepEqual(p.out, []); assert.deepEqual(p.log, []); await p.done();
});
check('without saved data allowed, the hub still works', async () => {
  const ctx = await browser.newContext(); await ctx.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); }); const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(base + '#checklist'); await p.click('.cks label'); await p.evaluate(() => HC.go2('task')); await p.click('.st-nav .pri'); assert.equal(await p.textContent('.st-n'), 'Step 2 of 10'); assert.deepEqual(errs, []); await ctx.close();
}, 'once');

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('Run npm run build first.'); process.exit(1); }
  await new Promise((ok) => srv.listen(0, ok)); base = `http://localhost:${srv.address().port}/`; browser = await chromium.launch(); const t0 = Date.now(), todo = jobs.slice();
  const one = async () => { for (let j; (j = todo.shift());) { const t = Date.now(); try { await Promise.race([j[1](), new Promise((_, no) => setTimeout(no, 50000, new Error('took longer than 50 s')))]); passed++; console.log(`ok   ${j[0]} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { fails.push(j[0]); console.log(`FAIL ${j[0]}\n     ${String(e.message).split('\n').slice(0, 40).join('\n     ')}`); } } };
  await Promise.all(Array.from({ length: 5 }, one)); await browser.close(); srv.close();
  console.log(`\n${passed} passed, ${fails.length} failed, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(fails.length ? 1 : 0);
})();
