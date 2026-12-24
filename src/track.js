/* Honeycomb Hub · feedback, and (only if site.json → feedback.usage is true) page counts.
   One way out: a URL-encoded POST to the team's Google Form, under its one field, holding JSON the team's sheet reads
   (support/README.md). The form is the Beekeeper hub's, so the envelope is the one its script accepts, and every page and
   section is marked honeycomb-…: that keeps the two projects apart in the sheet. The hub adds no account, cookie, stored ID
   or time, and masks emails, links, handles, IDs and long numbers in the text. That is not a promise of anonymity: people
   can write anything. Google's answer can't be read either, so the hub never says that something arrived.
   A Claude preview sends nothing at all: it stops before a request is made. */
(function (root) {
  'use strict';
  const HC = root.HC, nav = root.navigator || {}, cfg = (HC.site && HC.site.feedback) || {};
  const FORM = /^https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]{20,}\/formResponse$/.test(cfg.form || '') ? cfg.form : '', FIELD = /^entry\.\d{4,}$/.test(cfg.field || '') ? cfg.field : '';
  const PREVIEW = HC.variant === 'artifact', CAN = !!(FORM && FIELD), USAGE = CAN && cfg.usage === true && HC.variant === 'web' && nav.doNotTrack !== '1' && !nav.globalPrivacyControl;
  /* Letters of every script, so 홍길동@예시.테스트 and (@jörg) are found too. In Korean a particle may hang on to the end of
     an address (…example.com로): it goes with it. What is left with an @ in it is a handle or half an address. */
  const WORD = '\\p{L}\\p{M}\\p{N}', EMAIL = new RegExp(`[${WORD}._%+'-]+@[${WORD}-]+(?:\\.[${WORD}-]+)+`, 'gu'), HANDLE = new RegExp(`[${WORD}._%+'-]*@[${WORD}_.-]{2,}`, 'gu');
  const clean = HC.clean = (s, max) => {
    let t = String(s == null ? '' : s).normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ')
      .replace(/@shopping\s*research/gi, '/shoppingresearch') /* GPT's command, not a person */
      .replace(EMAIL, '[email]').replace(/\b(?:https?:\/\/|www\.)\S+/gi, '[link]').replace(HANDLE, '[name]')
      .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '[id]').replace(/\b(?=[0-9a-f]*\d)[0-9a-f]{16,}\b/gi, '[id]').replace(/\b(?=[a-z0-9]*\d)(?=[a-z0-9]*[a-z])[a-z0-9]{20,}\b/gi, '[id]')
      .replace(/\+?\d[\d\s().-]{6,}\d/g, '[number]').replace(/\b\d{5,}\b/g, '[number]').replace(/\s+/g, ' ').trim();
    if (t.length > (max || 1000)) t = t.slice(0, max || 1000); return t;
  };
  const mark = (s) => { const x = 'honeycomb-' + String(s || 'general'); return /^[a-z0-9][a-z0-9-]{0,59}$/.test(x) ? x : 'honeycomb-general'; };
  const device = () => ((root.innerWidth || 1200) < 921 ? 'phone' : 'desktop');
  const post = (events, signal) => root.fetch(FORM, { method: 'POST', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal, headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: FIELD + '=' + encodeURIComponent(JSON.stringify({ hub: 'beekeeper', v: HC.variant === 'file' ? 'file' : 'web', events })) });
  HC.canSend = CAN && !PREVIEW;
  /* → 'sent' (handed over, not confirmed), 'offline', 'failed', 'blocked' (a Claude preview, online or not) or 'off' (no
     form set). */
  HC.sendFeedback = (f) => new Promise((done) => {
    if (PREVIEW) { done('blocked'); return; }
    if (!CAN) { done('off'); return; }
    if (nav.onLine === false) { done('offline'); return; }
    const ev = { t: 'feedback', d: device(), source: f.source === 'page' ? 'page' : 'form', page: mark(f.page), section: mark(f.section) };
    if (f.kind) ev.kind = f.kind; if (f.rating) ev.rating = String(f.rating); if (f.text) ev.text = `[${HC.lang}] ` + clean(f.text, 990);
    const ctl = root.AbortController ? new root.AbortController() : null, t = root.setTimeout(() => ctl && ctl.abort(), 20000), end = (r) => { root.clearTimeout(t); done(r); };
    try { post([ev], ctl ? ctl.signal : undefined).then(() => end('sent'), () => end(nav.onLine === false ? 'offline' : 'failed')); } catch (e) { end('failed'); }
  });
  let last = '';
  HC.countPage = (page, section) => { if (!USAGE || page === last) return; last = page; try { post([{ t: 'page', d: device(), page: mark(page), section: mark(section) }]).catch(() => {}); } catch (e) { /* never in the way */ } };
})(window);
