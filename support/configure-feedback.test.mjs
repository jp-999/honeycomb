// Exercise a copy of the CLI in a disposable checkout. No real Hub settings or Google services are touched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const id = '1FAIpQL' + 'HoneycombFixture_'.repeat(3);
const base = 'https://docs.google.com/forms/d/e/' + id;
const entry = 'entry.123456789';
const sample = base + '/viewform?usp=pp_url&' + entry + '=Discard%20Me';
const fixture = '{"other":"unchanged", "feedback":{ "form": "", "field": "", "usage":false }}\n';

function checkout(t, json = fixture) {
  const root = mkdtempSync(join(tmpdir(), 'hc-test-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  mkdirSync(join(root, 'content')); mkdirSync(join(root, 'support'));
  const cli = join(root, 'support', 'configure-feedback.mjs'), file = join(root, 'content', 'site.json');
  copyFileSync(new URL('./configure-feedback.mjs', import.meta.url), cli);
  writeFileSync(file, json);
  return {
    run(input, ...args) {
      const result = spawnSync(process.execPath, [cli, ...args], {cwd: root, input, encoding: 'utf8', timeout: 5000});
      assert.ifError(result.error);
      assert.doesNotMatch(result.stdout + result.stderr, /Discard|HoneycombFixture|123456789/);
      assert.deepEqual(readdirSync(join(root, 'content')), ['site.json']);
      return result.status;
    },
    read: () => readFileSync(file, 'utf8')
  };
}
test('dry run validates the checkout without writing', t => {
  const f = checkout(t);
  assert.equal(f.run(sample, '--dry-run'), 0); assert.equal(f.read(), fixture);
});
test('only the endpoint and key change and the answer is discarded', t => {
  const f = checkout(t);
  const expected = fixture.replace('""', '"' + base + '/formResponse"').replace('""', '"' + entry + '"');
  assert.equal(f.run(sample+'\n'), 0); assert.equal(f.read(), expected);
  assert.equal(f.run(sample.replace('/forms/', '/forms/u/0/').replace('usp=pp_url&','')), 0);
  assert.equal(f.read(), expected);
});
test('rejects invalid URLs, ambiguous fields and unrelated command line arguments', t => {
  const f = checkout(t);
  for (const bad of ['', sample.replace('https:', 'http:'), sample.replace('.com/', '.com.invalid/'),
    sample.replace('docs.', 'user@docs.'), sample.replace('viewform','edit'), sample.replace(id,'bad'),
    sample.replace(entry,'entry.invalid'), sample.replace(entry,'entry.1'), sample.split('&')[0],
    sample + '&' + entry + '=duplicate', sample + '&entry.34567=other', sample + '&other=1', sample + '#tail',
    sample + '\n' + sample, sample + '%zz', sample.replace('Discard%20Me','')]) {
    assert.equal(f.run(bad), 1); assert.equal(f.read(), fixture);
  }
  assert.equal(f.run(sample, '--write'), 1); assert.equal(f.read(), fixture);
});
test('refuses to rewrite unrelated fields or malformed settings', t => {
  for (const source of [fixture.replace('other','form'), '{}', '{', '{"feedback":{}}']) {
    const f = checkout(t, source);
    assert.equal(f.run(sample), 1); assert.equal(f.read(), source);
  }
});
