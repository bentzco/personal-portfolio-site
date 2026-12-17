import { z } from 'zod';

/**
 * Schemas for everything under /content. The site imports content as plain typed objects (no zod at
 * runtime); `npm run validate:content` parses it with these schemas before every build and in CI.
 */

const nonEmpty = z.string().trim().min(1, 'must not be empty');
const url = z.url({ protocol: /^https?$/, error: 'must be an http(s) URL' });
/** Year and month, e.g. "2023-08". */
const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'must look like YYYY-MM');
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be lowercase-with-hyphens');

export const linkSchema = z.object({ label: nonEmpty, href: url });

export const profileSchema = z.object({
  name: nonEmpty,
  headline: nonEmpty,
  location: nonEmpty,
  summary: z.array(nonEmpty).min(1).max(4),
  email: z.email({ error: 'must be an email address' }),
  links: z.array(linkSchema).min(1),
  /** Path under /public of a portrait, ideally square; or omit to leave it out. */
  photo: z
    .string()
    .regex(
      /^[\w./-]+\.(jpe?g|png|webp|avif|svg)$/i,
      'must be a .jpg, .png, .webp, .avif or .svg path under /public',
    )
    .optional(),
  /** Path under /public of the downloadable resume, or omit to hide the button. */
  resumePdf: z
    .string()
    .regex(/^[\w./-]+\.pdf$/, 'must be a .pdf path under /public')
    .optional(),
});

export const roleSchema = z
  .object({
    id: slug,
    title: nonEmpty,
    org: nonEmpty,
    location: nonEmpty.optional(),
    start: yearMonth,
    /** Omit while the role is current. */
    end: yearMonth.optional(),
    kind: z.enum(['work', 'internship']),
    bullets: z.array(nonEmpty).min(1),
  })
  .refine((r) => r.end === undefined || r.end >= r.start, {
    error: 'end must not be before start',
    path: ['end'],
  });

export const projectSchema = z.object({
  slug,
  title: nonEmpty,
  tagline: nonEmpty,
  /** Omit if you would rather not date it. */
  year: z.number().int().min(2000).max(2100).optional(),
  status: z.enum(['complete', 'in-progress']),
  featured: z.boolean(),
  tags: z.array(nonEmpty).min(1),
  stack: z.array(nonEmpty).min(1),
  problem: nonEmpty,
  approach: z.array(nonEmpty).min(1),
  result: nonEmpty,
  links: z.array(linkSchema),
});

export const educationSchema = z.object({
  school: nonEmpty,
  degree: nonEmpty,
  /** Free text, e.g. "Expected 2027" or "Cum Laude". */
  note: nonEmpty.optional(),
  coursework: z.array(nonEmpty),
});

export const skillGroupSchema = z.object({ name: nonEmpty, items: z.array(nonEmpty).min(1) });

export const contentSchema = z
  .object({
    profile: profileSchema,
    experience: z.array(roleSchema).min(1),
    education: z.array(educationSchema),
    projects: z.array(projectSchema).min(1),
    skills: z.array(skillGroupSchema).min(1),
  })
  .superRefine((c, ctx) => {
    const dupes = (values: string[]) => values.filter((v, i) => values.indexOf(v) !== i);
    for (const d of dupes(c.projects.map((p) => p.slug))) {
      ctx.addIssue({
        code: 'custom',
        path: ['projects'],
        message: `duplicate project slug "${d}"`,
      });
    }
    for (const d of dupes(c.experience.map((r) => r.id))) {
      ctx.addIssue({ code: 'custom', path: ['experience'], message: `duplicate role id "${d}"` });
    }
    if (!c.projects.some((p) => p.featured)) {
      ctx.addIssue({
        code: 'custom',
        path: ['projects'],
        message: 'mark at least one project featured',
      });
    }
  });

export type Link = z.infer<typeof linkSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type Role = z.infer<typeof roleSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Education = z.infer<typeof educationSchema>;
export type SkillGroup = z.infer<typeof skillGroupSchema>;
export type Content = z.infer<typeof contentSchema>;

/** Turns zod issues into one readable line each: "projects[2].links[0].href: must be an http(s) URL". */
export function formatIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path
      .map((p, i) => (typeof p === 'number' ? `[${p}]` : i === 0 ? String(p) : `.${String(p)}`))
      .join('');
    return `${path || '(root)'}: ${issue.message}`;
  });
}

export function validateContent(
  input: unknown,
): { ok: true; content: Content } | { ok: false; errors: string[] } {
  const parsed = contentSchema.safeParse(input);
  return parsed.success
    ? { ok: true, content: parsed.data }
    : { ok: false, errors: formatIssues(parsed.error) };
}
