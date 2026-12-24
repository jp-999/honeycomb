/* Honeycomb feedback. One explicit submission posts one HC1 record to the team’s
   dedicated Google Form. See support/README.md for the linked sheet’s column order.
   No page views are sent. The private preview makes no requests. */
(function (root) {
  'use strict';
  const HC = root.HC, nav = root.navigator || {}, cfg = (HC.site && HC.site.feedback) || {};
  const FORM = /^https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]{20,}\/formResponse$/.test(cfg.form || '') ? cfg.form : '', FIELD = /^entry\.\d{4,}$/.test(cfg.field || '') ? cfg.field : '';
  const PREVIEW = HC.variant === 'artifact';
  const CAN = (HC.variant === 'web' || HC.variant === 'file') && !!(FORM && FIELD);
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
  const slug = (v) => /^[a-z0-9][a-z0-9-]{0,59}$/.test(v || '') ? v : 'general';
  // No field can add a separator. Normalize before replacing full-width pipes.
  const field = (v) => String(v).normalize('NFKC').replaceAll('|', '¦');
  const record = (f) => {
    const pageVote = f.source === 'page';
    const language = ['en', 'de', 'ko'].includes(HC.lang) ? HC.lang : 'en';
    const kind = !pageVote && HC.EN.pages.feedback.f.kinds.includes(f.kind) ? f.kind : '';
    const rating = pageVote
      ? (f.rating === 'helpful' ? 'helpful' : ['not helpful', 'not-helpful'].includes(f.rating) ? 'not-helpful' : '')
      : /^[1-5]$/.test(f.rating) ? String(f.rating) : '';
    const device = (root.innerWidth || 1200) < 921 ? 'phone' : 'desktop';
    return ['HC1', HC.variant, language, pageVote ? 'page' : 'form', slug(f.section), slug(f.page),
      kind, rating, device, clean(f.text, 990)].map(field).join('|');
  };
  HC.canSend = CAN;
  // With no-cors the browser cannot confirm acceptance. 'sent' means handed off.
  HC.sendFeedback = async (f) => {
    if (PREVIEW) return 'blocked';
    if (!CAN) return 'off';
    if (nav.onLine === false) return 'offline';
    const ctl = root.AbortController ? new root.AbortController() : null;
    const timeout = root.setTimeout(() => ctl && ctl.abort(), 20000);
    try {
      await root.fetch(FORM, {
        method: 'POST', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
        signal: ctl ? ctl.signal : undefined,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams([[FIELD, record(f)]]).toString()
      });
      return 'sent';
    } catch (e) {
      return nav.onLine === false ? 'offline' : 'failed';
    } finally { root.clearTimeout(timeout); }
  };
})(window);
