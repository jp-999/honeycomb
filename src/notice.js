/* Honeycomb Hub · the notice: one message for everyone that pops up every time the hub is opened, until the problem is fixed.
   content/site.json → notice switches it on and off (and with it every reminder below), the words are in
   content/<lang>/notice.mjs. It never comes up while someone moves around in the hub, only when they open it. */
(function (root) {
  'use strict';
  const HC = root.HC, esc = HC.esc, I = HC.icon, rich = HC.rich, doc = root.document, N = HC.site.notice || {}, on = N.on === true;
  const W = () => HC.D.notice; let d = null, back = null;

  const line = (c, ic, t) => `<p class="${c}">${I(ic, 18)}<span>${rich(t)}</span></p>`;
  const card = (x) => `<section class="nt-c"><h3>${rich(x.t)}</h3><p>${rich(x.d)}</p>${line('nt-no', 'no', x.no)}${line('nt-ok', 'ok', x.yes)}</section>`;
  const shot = (s, i) => `<button type="button" class="shot" data-zoom aria-label="${HC.te('enlarge')}: ${esc(HC.fmt(W().alt, { n: i + 1 }))}"><img src="${esc(s.src)}" width="${s.w}" height="${s.h}" alt="${esc(HC.fmt(W().alt, { n: i + 1 }))}" decoding="async"></button>`;
  /* What it looks like when it works, drawn: a question from GPT with choices to click. The picture in the thread shows part of a task. */
  const choices = () => { const row = (w, me) => `<i class="${me ? 'me' : ''}"><u></u><s style="width:${w}%"></s></i>`; return `<div class="nt-d" aria-hidden="true"><b></b>${row(46)}${row(62, true)}<b class="b2"></b>${row(54, true)}${row(40)}</div>`; };

  const open = () => {
    if (!on || (d && d.open)) return;
    if (!d) {
      d = HC.h('<dialog class="nt" aria-labelledby="nt-t" aria-describedby="nt-d"></dialog>'); doc.body.appendChild(d);
      d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-x]')) d.close(); });
      d.addEventListener('close', () => { if (back && back !== doc.body && back.isConnected) back.focus({ preventScroll: true }); back = null; if (HC.$('#view .page.p-home')) HC.tour.offer(); /* newcomers: first this, then the tour */ });
    }
    const w = W();
    d.innerHTML = `<header role="presentation"><span class="nt-i">${HC.art.hex(I('alert', 24))}</span><div><p class="nt-tag">${rich(w.tag)}</p><h2 id="nt-t" tabindex="-1">${rich(w.t)}</h2></div><button type="button" class="ib" data-x aria-label="${HC.te('close')}">${I('x', 20)}</button></header>
      <div class="nt-b" tabindex="0" role="group" aria-labelledby="nt-t"><p id="nt-d">${rich(w.d)}</p><div class="nt-g">${w.items.map(card).join('')}</div>
        <div class="nt-p"><figure><div class="nt-s3">${(N.pictures || []).map(shot).join('')}</div><figcaption class="nt-no">${I('no', 18)}<span>${rich(w.bad)}</span></figcaption></figure><figure>${choices()}<figcaption class="nt-ok">${I('ok', 18)}<span>${rich(w.good)}</span></figcaption></figure>
          <div class="nt-w"><p>${rich(w.where)}</p><p>${rich(w.six)}</p></div></div></div>
      <footer><div class="row">${HC.ext(N.thread, `${esc(w.go)} ${I('ext', 16)}`, 'btn pri big')}<button type="button" class="btn big" data-x>${esc(w.ok)}</button></div><p>${rich(w.foot)}</p></footer>`;
    back = doc.activeElement; d.showModal(); HC.$('h2', d).focus({ preventScroll: true });
  };

  /* While it is on, a short reminder stays where people look for the same problem: on these pages and in these answers. */
  const strip = () => `<aside class="note no nt-r" role="note">${I('alert', 20)}<div><b>${rich(W().now)}</b><p>${rich(W().nowD)} <button type="button" data-notice>${esc(W().what)}</button></p></div></aside>`;
  HC.notice = {
    on, open,
    start: () => { if (on) root.setTimeout(open, 250); },
    page: (host, id) => { if (!on || (N.pages || []).indexOf(id) < 0 || (id === 'task' && HC.type() !== 'two')) return; const h = HC.$('.ph', host); if (h) h.insertAdjacentHTML('afterend', strip()); },
    answer: (id) => (on && (N.answers || []).indexOf(id) >= 0 ? strip() : '')
  };
  doc.addEventListener('click', (e) => { if (e.target.closest('[data-notice]')) open(); });
})(window);
