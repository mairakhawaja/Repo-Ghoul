import { afterEach, describe, expect, it } from 'vitest';
import { makeEmptyDir, makeRepo, type TempRepo } from '../test-utils.js';
import { collectTodos } from './todos.js';

let repo: TempRepo | undefined;
afterEach(() => repo?.cleanup());

describe('collectTodos', () => {
  it('counts TODO, FIXME and HACK in comments', async () => {
    repo = makeRepo({
      'a.ts': '// TODO: one\nconst x = 1; // FIXME two\n/* HACK three */\n',
      'b.css': '/* TODO: four */\n',
      'c.sh': '# TODO: five\n',
    });
    expect(await collectTodos(repo.dir)).toEqual({ status: 'ok', value: { count: 5 } });
  });

  it('ignores the words outside comments, markdown and JSON', async () => {
    repo = makeRepo({
      'a.ts': 'const TODO = 1;\nconst s = "FIXME";\n',
      'notes.md': '# TODO list\n',
      'data.json': '{"TODO": "x"}\n',
    });
    expect(await collectTodos(repo.dir)).toEqual({ status: 'ok', value: { count: 0 } });
  });

  it('skips lockfiles, minified files and binary files', async () => {
    repo = makeRepo({
      'package-lock.json': '// TODO\n',
      'app.min.js': '// TODO\n',
      'img.js': 'abc\0// TODO\n',
    });
    expect(await collectTodos(repo.dir)).toEqual({ status: 'ok', value: { count: 0 } });
  });

  it('is unknown outside a git repository', async () => {
    repo = makeEmptyDir();
    expect((await collectTodos(repo.dir)).status).toBe('unknown');
  });

  it('skips files that match the ignore globs', async () => {
    repo = makeRepo({
      'src/a.ts': '// TODO: real\n',
      'test/fixtures/b.ts': '// TODO: fixture\n',
      'src/c.test.ts': '// FIXME: test data\n',
    });
    const all = await collectTodos(repo.dir);
    expect(all).toEqual({ status: 'ok', value: { count: 3 } });
    const filtered = await collectTodos(repo.dir, { ignore: ['test/fixtures/**', '**/*.test.ts'] });
    expect(filtered).toEqual({ status: 'ok', value: { count: 1 } });
  });

  it('matches dotfiles and treats an empty ignore list as no ignores', async () => {
    repo = makeRepo({ '.hidden/a.ts': '// TODO\n' });
    expect(await collectTodos(repo.dir, { ignore: [] })).toEqual({
      status: 'ok',
      value: { count: 1 },
    });
    expect(await collectTodos(repo.dir, { ignore: ['.hidden/**'] })).toEqual({
      status: 'ok',
      value: { count: 0 },
    });
  });
});
