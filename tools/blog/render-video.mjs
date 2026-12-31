// Draws scaling.html frame by frame in Chromium and encodes blog/assets/scaling-<theme>.mp4 plus a poster.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'),
  here = path.dirname(fileURLToPath(import.meta.url)),
  out = path.join(here, '../../blog/assets'),
  FPS = 30;
const b = await chromium.launch();
await Promise.all(
  ['light', 'dark'].map(async th => {
    const p = await b.newPage();
    await p.goto(pathToFileURL(path.join(here, 'scaling.html')).href + '#' + th);
    await p.evaluate(() => document.fonts.ready);
    const shot = async t =>
      Buffer.from(
        (
          await p.evaluate(t => {
            renderFrame(t);
            return c.toDataURL('image/jpeg', 0.96);
          }, t)
        ).split(',')[1],
        'base64',
      );
    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-c:v',
        'mjpeg',
        '-framerate',
        FPS,
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-tune',
        'animation',
        '-crf',
        '23',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        path.join(out, `scaling-${th}.mp4`),
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    const n = (await p.evaluate(() => DUR)) * FPS;
    for (let i = 0; i < n; i++)
      if (!ff.stdin.write(await shot(i / FPS))) await new Promise(r => ff.stdin.once('drain', r));
    ff.stdin.end();
    if (await new Promise(r => ff.on('close', r))) throw new Error('ffmpeg failed');
    fs.writeFileSync(path.join(out, `scaling-${th}.jpg`), await shot(10.5));
  }),
);
await b.close();
