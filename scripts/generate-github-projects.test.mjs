import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('only published public docs projects are listed and identical reruns do not rewrite output', () => {
  const root = mkdtempSync(join(tmpdir(), 'project-list-'));
  try {
    mkdirSync(join(root, 'scripts'));
    mkdirSync(join(root, 'docs'));
    const script = join(root, 'scripts', 'generate-github-projects.mjs');
    copyFileSync(fileURLToPath(new URL('./generate-github-projects.mjs', import.meta.url)), script);
    const mock = join(root, 'mock.mjs');
    writeFileSync(mock, `
      const repo = (name, extra = {}) => ({
        name, has_pages: true, private: false, fork: false, archived: false,
        default_branch: 'main', pushed_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z', ...extra
      });
      globalThis.fetch = async url => {
        if (url.includes('/users/')) return {ok:true, json:async()=>[
          repo('published'), repo('not-published', {has_pages:false}),
          repo('private', {private:true}), repo('archived', {archived:true}),
          repo('fork', {fork:true}), repo('leemgs.github.io'), repo('no-docs')
        ]};
        if (url.includes('/published/contents/docs')) return {ok:true, json:async()=>[]};
        if (url.includes('/no-docs/contents/docs')) return {ok:false,status:404};
        throw new Error('Unexpected request: ' + url);
      };
    `);
    const run = () => spawnSync(process.execPath, ['--import', mock, script], {encoding:'utf8'});
    const output = join(root,'docs','github-projects.json');
    const first = run();
    assert.equal(first.status,0,first.stderr);
    const payload = JSON.parse(readFileSync(output,'utf8'));
    assert.deepEqual(payload.projects.map(p => p.name), ['published']);
    // Set an unmistakable old timestamp; it must survive the second run.
    payload.generated_at = '2000-01-01T00:00:00Z';
    writeFileSync(output, JSON.stringify(payload));
    const second = run();
    assert.equal(second.status,0,second.stderr);
    assert.equal(JSON.parse(readFileSync(output,'utf8')).generated_at, payload.generated_at);
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});
