import type { Role } from '../src/content/schema';

// Newest first. Dates are YYYY-MM; leave `end` out for a current role.
// PLACEHOLDER CONTENT
export const experience: Role[] = [
  {
    id: 'company-one',
    title: 'Current Job Title',
    org: 'Company One',
    start: '2023-01',
    kind: 'work',
    bullets: [
      'Placeholder: describe something you built or improved, and who used it.',
      'Placeholder: describe a project, naming the tools and methods you used.',
      'Placeholder: describe a result, with a number if you have one.',
      'Placeholder: describe something you own or maintain day to day.',
    ],
  },
  {
    id: 'company-two',
    title: 'Previous Job Title',
    org: 'Company Two',
    start: '2021-06',
    end: '2022-12',
    kind: 'work',
    bullets: [
      'Placeholder: describe the main thing you worked on in this role.',
      'Placeholder: describe what changed because of your work.',
    ],
  },
  {
    id: 'company-three',
    title: 'Internship Title',
    org: 'Company Three',
    start: '2020-06',
    end: '2020-09',
    kind: 'internship',
    bullets: [
      'Placeholder: describe what you delivered during the internship.',
      'Placeholder: describe a skill or tool you picked up and used.',
    ],
  },
];
