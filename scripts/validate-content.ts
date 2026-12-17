import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { content } from '../content/index';
import { validateContent } from '../src/content/schema';

// Each top-level key of the content lives in its own file; name it so the fix is one click away.
const FILES: Record<string, string> = {
  profile: 'content/profile.ts',
  experience: 'content/experience.ts',
  education: 'content/education.ts',
  projects: 'content/projects.ts',
  skills: 'content/skills.ts',
};

function withFile(error: string): string {
  const key = /^[a-z]+/.exec(error)?.[0] ?? '';
  const file = FILES[key];
  return file ? `${file} → ${error}` : error;
}

const result = validateContent(content);
const errors = result.ok ? [] : result.errors.map(withFile);

// The resume PDF must exist when the profile points at one.
const pdf = content.profile.resumePdf;
if (pdf && process.env.SKIP_PDF_CHECK !== '1' && !existsSync(resolve('public', pdf))) {
  errors.push(
    `content/profile.ts → profile.resumePdf: public/${pdf} does not exist (run "npm run resume:pdf" after a build)`,
  );
}

// So must the photo. It is shown small, so one straight off a phone would only slow the page down.
const MAX_PHOTO_KB = 300;
const { photo } = content.profile;
if (photo) {
  const file = resolve('public', photo);
  const kb = existsSync(file) ? Math.round(statSync(file).size / 1024) : null;
  if (kb === null) {
    errors.push(`content/profile.ts → profile.photo: public/${photo} does not exist`);
  } else if (kb > MAX_PHOTO_KB) {
    errors.push(
      `content/profile.ts → profile.photo: public/${photo} is ${kb} KB; resize it to about 400 x 400 (${MAX_PHOTO_KB} KB at most)`,
    );
  }
}

if (errors.length > 0) {
  console.error(
    `\nContent check failed (${errors.length} problem${errors.length > 1 ? 's' : ''}):\n`,
  );
  for (const e of errors) console.error(`  - ${e}`);
  console.error('\nFix the files in /content and run "npm run validate:content" again.\n');
  process.exit(1);
}
console.log(
  `Content OK: ${content.projects.length} projects, ${content.experience.length} roles, ${content.skills.length} skill groups.`,
);
