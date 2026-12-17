import { describe, expect, it } from 'vitest';
import { content } from '../../../content';
import { validateContent } from '../../../src/content/schema';
import type { Content } from '../../../src/content/schema';

type Mutate = (c: Content) => void;

const errorsFor = (mutate: Mutate): string[] => {
  const c = structuredClone(content);
  mutate(c);
  const r = validateContent(c);
  return r.ok ? [] : r.errors;
};

const cases: [string, Mutate, RegExp][] = [
  [
    'empty name',
    (c) => {
      c.profile.name = '  ';
    },
    /^profile\.name: must not be empty/,
  ],
  [
    'bad email',
    (c) => {
      c.profile.email = 'nope';
    },
    /^profile\.email: must be an email/,
  ],
  [
    'non-http link',
    (c) => {
      c.profile.links[0]!.href = 'javascript:alert(1)';
    },
    /^profile\.links\[0\]\.href: must be an http\(s\) URL/,
  ],
  [
    'bad slug',
    (c) => {
      c.projects[0]!.slug = 'Bad Slug';
    },
    /^projects\[0\]\.slug: must be lowercase-with-hyphens/,
  ],
  [
    'bad month',
    (c) => {
      c.experience[0]!.start = '2024-13';
    },
    /^experience\[0\]\.start: must look like YYYY-MM/,
  ],
  [
    'end before start',
    (c) => {
      c.experience[0]!.start = '2024-05';
      c.experience[0]!.end = '2024-01';
    },
    /^experience\[0\]\.end: end must not be before start/,
  ],
  [
    'duplicate slug',
    (c) => {
      c.projects[1]!.slug = c.projects[0]!.slug;
    },
    /^projects: duplicate project slug/,
  ],
  [
    'no featured project',
    (c) => {
      for (const p of c.projects) p.featured = false;
    },
    /^projects: mark at least one project featured/,
  ],
  [
    'resume not a pdf',
    (c) => {
      c.profile.resumePdf = 'resume.docx';
    },
    /^profile\.resumePdf: must be a \.pdf path/,
  ],
  [
    'photo not a picture',
    (c) => {
      c.profile.photo = 'me.heic';
    },
    /^profile\.photo: must be a \.jpg/,
  ],
  [
    'missing tags',
    (c) => {
      c.projects[0]!.tags = [];
    },
    /^projects\[0\]\.tags/,
  ],
];

describe('content schema', () => {
  it('shipped content is valid', () => {
    const r = validateContent(content);
    expect(r.ok ? [] : r.errors).toEqual([]);
  });

  it.each(cases)('%s → readable error', (_, mutate, pattern) => {
    const errors = errorsFor(mutate);
    expect(
      errors.some((e) => pattern.test(e)),
      errors.join('\n'),
    ).toBe(true);
  });

  it('reports every problem at once, one line each', () => {
    const errors = errorsFor((c) => {
      c.profile.email = 'x';
      c.projects[0]!.slug = 'X';
    });
    expect(errors.length).toBeGreaterThanOrEqual(2);
    for (const e of errors) expect(e).not.toContain('\n');
  });
});
