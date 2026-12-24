// Takes the hub's screenshots out of the original recording (needs ffmpeg and Playwright):
//   WALKTHROUGH="/path/to/recording.mp4" node scripts/stills.mjs
// What to show and cover is in content/clips.mjs → STILLS.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, existsSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { STILLS } from '../content/clips.mjs';
import { drawScenes } from './scenes.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), SRC = process.env.WALKTHROUGH;
if (!SRC || !existsSync(SRC)) { console.error('Set WALKTHROUGH to the original recording.'); process.exit(1); }
const tmp = mkdtempSync(join(tmpdir(), 'honeycomb-stills-'));
await drawScenes(tmp, Object.values(STILLS).flatMap((s) => s.covers || []).map(([, , w, h, words]) => [w, h, words]));
mkdirSync(join(ROOT, 'media/shots'), { recursive: true });
for (const [name, s] of Object.entries(STILLS)) {
  const [x, y, w, h] = s.box, covers = s.covers || []; let at = '[0:v]'; const f = [];
  covers.forEach(([cx, cy], i) => { f.push(`${at}[${i + 1}:v]overlay=${cx}:${cy}[c${i}]`); at = `[c${i}]`; });
  const ring = s.ring ? `drawbox=x=${s.ring[0]}:y=${s.ring[1]}:w=${s.ring[2]}:h=${s.ring[3]}:color=0xF5A800@1:t=7,` : '';
  f.push(`${at}${ring}crop=${w}:${h}:${x}:${y},scale=${Math.min(1400, w)}:-2:flags=lanczos`);
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(s.at), '-i', SRC, ...covers.flatMap(([, , cw, ch]) => ['-i', join(tmp, `cover-${cw}x${ch}.png`)]), '-frames:v', '1', '-update', '1', '-filter_complex', f.join(';'), '-c:v', 'libwebp', '-quality', '84', '-map_metadata', '-1', join(ROOT, 'media/shots', name + '.webp')]);
}
rmSync(tmp, { recursive: true, force: true });
console.log(Object.keys(STILLS).length + ' screenshots in media/shots');
