import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * macOS and Windows filesystems are case-insensitive, and bundlers resolve imports without
 * extensions. So `Landscape.tsx` next to `landscape.ts` builds on Linux but can resolve to the
 * wrong file on a Mac. Fail on any two files in one folder whose names match ignoring case and
 * the source extension.
 */
const SOURCE_EXT = /\.(tsx?|jsx?|mjs|cjs|mts|cts)$/i;

function repoFiles(): string[] {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    encoding: 'utf8',
  });
  // Skip files deleted from the working tree but still in the index.
  return out.split('\n').filter((f) => f !== '' && existsSync(f));
}

export function findClashes(paths: readonly string[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const p of paths) {
    const key = p.replace(SOURCE_EXT, '').toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return [...groups.values()].filter((g) => g.length > 1);
}

describe('case-insensitive path clashes', () => {
  it('detects the Landscape.tsx / landscape.ts case', () => {
    expect(findClashes(['src/c/Landscape.tsx', 'src/c/landscape.ts', 'src/c/Hero.tsx'])).toEqual([
      ['src/c/Landscape.tsx', 'src/c/landscape.ts'],
    ]);
    expect(findClashes(['a/README.md', 'a/readme.md'])).toHaveLength(1);
    expect(findClashes(['a/x.module.css', 'a/x.tsx'])).toHaveLength(0);
  });

  it('no two files in the repo collide on a case-insensitive filesystem', () => {
    const clashes = findClashes(repoFiles());
    expect(clashes, clashes.map((g) => g.join(' <-> ')).join('\n')).toEqual([]);
  });
});
