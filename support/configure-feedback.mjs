// Local maintenance only. Never fetch the URL, echo the prefilled answer or add this script to the Hub.
import { readFileSync, writeFileSync, renameSync, unlinkSync, lstatSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { isDeepStrictEqual } from 'node:util';

const target = new URL('../content/site.json', import.meta.url);

function settings(input) {
  // Accept canonical Google Forms responder paths only. No redirects, fragment, credentials or extra questions.
  const path = /^https:\/\/docs\.google\.com\/forms\/(?:u\/\d+\/)?d\/e\/(1FAIpQL[A-Za-z0-9_-]{40,64})\/viewform\?([^#\s]+)$/;
  const match = input.trim().match(path);
  if (!match) throw Error('Expected the full Google Forms prefilled responder link.');
  const params = match[2].split('&');
  const fields = params.filter(item => item !== 'usp=pp_url');
  const entry = fields[0]?.match(/^(entry\.[1-9]\d{3,9})=.+$/);
  if (params.length > 2 || fields.length !== 1 || !entry || /%(?![\da-f]{2})/i.test(fields[0])) {
    throw Error('Expected one prefilled paragraph answer and a single numeric entry key.');
  }
  return { form: 'https://docs.google.com/forms/d/e/' + match[1] + '/formResponse', field: entry[1] };
}

function configure(values, dryRun) {
  const stat = lstatSync(target);
  if (!stat.isFile()) throw Error();
  const old = readFileSync(target, 'utf8');
  const expected = JSON.parse(old);
  const updated = old.replace(/("(form|field)"\s*:\s*)"(?:[^"\\]|\\.)*"/g,
    (_, key, name) => key + JSON.stringify(values[name]));
  // Check that the only changes are the two intended values, preserving layout and all other settings.
  Object.assign(expected.feedback, values);
  if (!isDeepStrictEqual(JSON.parse(updated), expected)) throw Error();
  if (dryRun) return 'Dry run passed. No changes written.';
  if (old === updated) return 'Feedback settings already match.';
  const tmp = new URL('./.site-feedback-' + process.pid + '.tmp', target);
  writeFileSync(tmp, updated, {flag: 'wx', mode: stat.mode});
  try {
    if (readFileSync(target, 'utf8') !== old) throw Error();
    renameSync(tmp, target);
  } catch (error) { unlinkSync(tmp); throw error; }
  return 'Updated the Honeycomb form and field in content/site.json. Rebuild the Hub to apply them.';
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== '--dry-run')) {
    throw Error('Usage: node support/configure-feedback.mjs [--dry-run] (paste the link on standard input)');
  }
  if (process.stdin.isTTY) process.stderr.write('Paste the prefilled link and press Enter.\n');
  const lines = createInterface({input: process.stdin, terminal: false, crlfDelay: Infinity});
  let input;
  for await (const line of lines) {
    if (input !== undefined) throw Error('Expected exactly one prefilled link.');
    input = line;
    if (process.stdin.isTTY) break;
  }
  const values = settings(input || '');
  try { console.log(configure(values, args.length === 1)); }
  catch { throw Error('Unable to safely update content/site.json. Check the checkout and try again.'); }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
