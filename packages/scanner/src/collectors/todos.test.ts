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
});
