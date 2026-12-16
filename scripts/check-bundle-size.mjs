// Fails if total gzipped JS in dist/ exceeds the brief's 150 KB budget.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT = 150 * 1024;
const walk = (d) =>
  readdirSync(d).flatMap((f) =>
    statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)],
  );
const js = walk('dist').filter((f) => f.endsWith('.js'));
let total = 0;
for (const f of js) {
  const gz = gzipSync(readFileSync(f)).length;
  total += gz;
  console.log(`${(gz / 1024).toFixed(1).padStart(7)} KB  ${f}`);
}
console.log(
  `${(total / 1024).toFixed(1).padStart(7)} KB  total gzipped JS (limit ${LIMIT / 1024} KB)`,
);
if (total > LIMIT) process.exit(1);
