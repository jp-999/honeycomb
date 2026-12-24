// Feedback (src/track.js): what leaves the browser, and what never does: npm test
// The code runs in a made-up browser whose fetch only writes down what it was asked for. Nothing is ever sent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect, LANGS } from '../scripts/build.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), SRC = readFileSync(join(ROOT, 'src/track.js'), 'utf8');
const { site, lang } = (await collect()).data;

function hub({ variant = 'web', online = true, l = 'en', usage = site.feedback.usage, answer = () => Promise.resolve({}) } = {}) {
  const calls = [], win = { HC: { variant, lang: l, site: { feedback: { ...site.feedback, usage } } }, navigator: { onLine: online }, innerWidth: 1366, setTimeout, clearTimeout, AbortController, fetch: (...a) => { calls.push(a); return answer(); } };
  new Function('window', SRC)(win); return { HC: win.HC, calls };
}
const F = { page: 'proof', section: 'task', kind: 'An idea', rating: 4, text: 'Mehr Beispiele, bitte' };

test('the Claude preview never makes a request, online or offline', async () => {
  for (const online of [true, false]) for (const usage of [false, true]) {
    const { HC, calls } = hub({ variant: 'artifact', online, usage });
    assert.equal(HC.canSend, false); assert.equal(await HC.sendFeedback(F), 'blocked'); assert.equal(await HC.sendFeedback({ source: 'page', page: 'proof', section: 'task', rating: 'helpful' }), 'blocked'); HC.countPage('proof', 'task');
    assert.deepEqual(calls, []);
  }
});
test('the other versions keep their route: the same form, field and envelope', async () => {
  for (const [variant, v] of [['web', 'web'], ['file', 'file']]) {
    const { HC, calls } = hub({ variant, l: 'de' }); assert.equal(await HC.sendFeedback(F), 'sent'); assert.equal(calls.length, 1);
    const [url, o] = calls[0]; assert.equal(url, site.feedback.form); assert.match(url, /^https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]+\/formResponse$/);
    assert.deepEqual([o.method, o.mode, o.credentials, o.referrerPolicy, o.headers['Content-Type']], ['POST', 'no-cors', 'omit', 'no-referrer', 'application/x-www-form-urlencoded;charset=UTF-8']);
    const body = new URLSearchParams(o.body); assert.deepEqual([...body.keys()], [site.feedback.field]);
    assert.deepEqual(JSON.parse(body.get(site.feedback.field)), { hub: 'beekeeper', v, events: [{ t: 'feedback', d: 'desktop', source: 'form', page: 'honeycomb-proof', section: 'honeycomb-task', kind: 'An idea', rating: '4', text: '[de] Mehr Beispiele, bitte' }] });
  }
});
test('offline or failed: nothing is called sent; page counts stay off', async () => {
  const off = hub({ online: false }); assert.equal(await off.HC.sendFeedback(F), 'offline'); assert.deepEqual(off.calls, []);
  const bad = hub({ answer: () => Promise.reject(new Error('no')) }); assert.equal(await bad.HC.sendFeedback(F), 'failed');
  const web = hub(); assert.equal(site.feedback.usage, false); web.HC.countPage('proof', 'task'); assert.deepEqual(web.calls, []);
});
test('emails and @names are masked in every script, also in brackets', () => {
  const { HC } = hub();
  for (const [from, to] of [
    ['Write to me.too+hub@example.org, please', 'Write to [email], please'], ['(me@example.org)', '([email])'], ['Ask @sam.lee or (@sam_lee)!', 'Ask [name] or ([name])!'],
    ['Schreib an jörg.müller@beispiel.example.', 'Schreib an [email].'], ['Schreib an größe@straße-köln.example, danke', 'Schreib an [email], danke'], ['Frag (@jörg_müller) oder @Änne', 'Frag ([name]) oder [name]'], ['„@jürgen“, @über-uns', '„[name]“, [name]'],
    ['이메일은 홍길동@예시.테스트 입니다', '이메일은 [email] 입니다'], ['(hong@example.com)로 보내 주세요', '([email])로 보내 주세요'], ['hong@example.com로 보내 주세요', '[email] 보내 주세요'], ['(@홍길동)님에게 물어봤어요', '([name])님에게 물어봤어요'], ['담당자@홍길동, 고마워요', '[name], 고마워요'],
    ['full width: hong＠example．com', 'full width: [email]'], ['half an address: someone@intranet', 'half an address: [name]'],
    /* not a person: GPT's own command, and a plain @ */
    ['I typed @shopping research and /shoppingresearch', 'I typed /shoppingresearch and /shoppingresearch'], ['3 items @ 5 dollars', '3 items @ 5 dollars'], ['z. B. bei Schritt 4 (Neon)', 'z. B. bei Schritt 4 (Neon)'],
    ['see https://example.org/a?b=c now', 'see [link] now'], ['call +49 170 1234567', 'call [number]']
  ]) assert.equal(HC.clean(from), to, from);
  assert.equal(HC.clean('가'.repeat(1200)).length, 1000);
});
test('the words around it: where feedback goes, and no promise of anonymity or delivery', () => {
  for (const l of LANGS) {
    const f = lang[l].pages.feedback.f, all = [JSON.stringify(lang[l].pages.feedback), JSON.stringify(lang[l].ui)].join('\n');
    assert.match(f.privacy, /Google/, l); assert.match(f.privacy, /Beekeeper Hub/, l); assert.match(lang[l].ui.helpful.where, /Google/, l); assert.doesNotMatch(all, /anonym|익명/i, l);
    assert.match(f.sent, { en: /can’t check whether it arrived/, de: /kann der Hub nicht prüfen/, ko: /확인할 수 없습니다/ }[l], l); assert.match(f.say.blocked, { en: /never sends anything/, de: /sendet nie etwas/, ko: /아무것도 보내지 않으므로/ }[l], l);
  }
  assert.doesNotMatch(readFileSync(join(ROOT, 'README.md'), 'utf8') + readFileSync(join(ROOT, 'support/README.md'), 'utf8'), /is anonymous|are anonymous|anonymous feedback|guarantee/i);
});
