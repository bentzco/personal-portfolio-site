import type { Profile } from '../src/content/schema';

// Everything about you that appears on the home and about pages, plus the contact icons.
// Edit freely; `npm run validate:content` tells you exactly what is wrong if a field is off.
// PLACEHOLDER CONTENT: everything in this folder is filler. The page title and description in
// index.html are filler too.
export const profile: Profile = {
  name: 'Your Name',
  headline: 'Your job title and a short line about the work you do.',
  location: 'Your City, State',
  summary: [
    'This is placeholder text. Use this first paragraph to say what you do, who you do it for and the tools you rely on most. Two or three sentences is plenty.',
    'Use this second paragraph for what you are working on or studying now, and something small that makes you sound like a person.',
  ],
  email: 'you@example.com',
  links: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/your-profile-name' },
    { label: 'GitHub', href: 'https://github.com/bentzco' },
  ],
  resumePdf: 'resume.pdf',
};
