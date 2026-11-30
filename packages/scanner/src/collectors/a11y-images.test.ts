import { afterEach, describe, expect, it } from 'vitest';
import { makeEmptyDir, makeRepo, type TempRepo } from '../test-utils.js';
import { collectImageAlt, countImagesWithoutAlt } from './a11y-images.js';

describe('countImagesWithoutAlt', () => {
  it.each([
    ['<img src="a.png">', 1],
    ['<img src="a.png" alt="A cat">', 0],
    ['<img src="a.png" alt="">', 0],
    ['<IMG SRC="a.png" ALT="x">', 0],
    ['<img src="a.png"/>', 1],
    ['<img\n  src="a.png"\n  alt="multi"\n/>', 0],
    ['<img\n  src="a.png"\n/>', 1],
    ['<img src={logo} />', 1],
    ['<img src={logo} alt={t("logo")} />', 0],
    ['<img src={logo} onClick={() => go(1 > 0)} />', 1],
    ['<img src={logo} {...props} />', 0],
    ['<img src="a.png" title="alt text" />', 1],
    ['<img src="a.png" data-alt="x" />', 1],
    ['<image href="a.png">', 0],
    ['<picture><img src="a.png"></picture><img src="b.png" alt="b">', 1],
  ])('%j gives %i', (source, expected) => {
    expect(countImagesWithoutAlt(source)).toBe(expected);
  });

  it('counts several images in one file', () => {
    expect(countImagesWithoutAlt('<img src=1><img src=2 alt=x><img src=3>')).toBe(2);
  });
});

let repo: TempRepo | undefined;
afterEach(() => repo?.cleanup());

describe('collectImageAlt', () => {
  it('sums images without alt across HTML, JSX and TSX files', async () => {
    repo = makeRepo({
      'index.html': '<img src="a.png"><img src="b.png" alt="b">',
      'src/Gallery.tsx':
        'export const G = () => <div><img src="c.png" /><img src="d.png" /></div>;',
      'notes.md': '<img src="ignored.png">',
    });
    expect(await collectImageAlt(repo.dir)).toEqual({
      status: 'ok',
      value: { critical: 3, serious: 0, moderate: 0, minor: 0 },
    });
  });

  it('is unknown when there are no web files', async () => {
    repo = makeRepo({ 'a.ts': 'export {};' });
    const r = await collectImageAlt(repo.dir);
    expect(r).toEqual({ status: 'unknown', reason: 'no HTML, JSX or TSX files found' });
  });

  it('is unknown outside a git repository', async () => {
    repo = makeEmptyDir();
    expect((await collectImageAlt(repo.dir)).status).toBe('unknown');
  });

  it('skips ignored files, and is unknown when everything is ignored', async () => {
    repo = makeRepo({
      'index.html': '<img src="a.png">',
      'examples/bad.html': '<img src="b.png">',
    });
    const r = await collectImageAlt(repo.dir, { ignore: ['examples/**'] });
    expect(r).toEqual({ status: 'ok', value: { critical: 1, serious: 0, moderate: 0, minor: 0 } });
    const none = await collectImageAlt(repo.dir, { ignore: ['**/*.html'] });
    expect(none.status).toBe('unknown');
  });
});
