import type { Project } from '../src/content/schema';

// Each project gets a card in the gallery and its own case study page at #/projects/<slug>.
// `tags` drive the gallery filters. `featured: true` projects are listed first.
// PLACEHOLDER CONTENT
export const projects: Project[] = [
  {
    slug: 'project-one',
    title: 'Project One',
    tagline: 'Placeholder: one sentence on what this project is and who it is for.',
    year: 2025,
    status: 'in-progress',
    featured: true,
    tags: ['Skill A', 'Skill B', 'Skill C'],
    stack: ['Tool one', 'Tool two', 'Tool three'],
    problem: 'Placeholder: describe the problem, and why it was worth solving.',
    approach: [
      'Placeholder: the first thing you did, and why you did it that way.',
      'Placeholder: the main thing you built, and how it works.',
      'Placeholder: how you tested it or got it in front of people.',
    ],
    result: 'Placeholder: what came out of it, with a number if you have one.',
    links: [],
  },
  {
    slug: 'project-two',
    title: 'Project Two',
    tagline: 'Placeholder: one sentence on what this project is and who it is for.',
    year: 2025,
    status: 'complete',
    featured: true,
    tags: ['Skill A', 'Skill D'],
    stack: ['Tool one', 'Tool two', 'Tool three'],
    problem: 'Placeholder: describe the problem, and why it was worth solving.',
    approach: [
      'Placeholder: the first thing you did, and why you did it that way.',
      'Placeholder: the main thing you built, and how it works.',
      'Placeholder: how you tested it or got it in front of people.',
    ],
    result: 'Placeholder: what came out of it, with a number if you have one.',
    links: [],
  },
  {
    slug: 'project-three',
    title: 'Project Three',
    tagline: 'Placeholder: one sentence on what this project is and who it is for.',
    year: 2024,
    status: 'complete',
    featured: false,
    tags: ['Skill B', 'Skill C'],
    stack: ['Tool one', 'Tool two', 'Tool three'],
    problem: 'Placeholder: describe the problem, and why it was worth solving.',
    approach: [
      'Placeholder: the first thing you did, and why you did it that way.',
      'Placeholder: the main thing you built, and how it works.',
      'Placeholder: how you tested it or got it in front of people.',
    ],
    result: 'Placeholder: what came out of it, with a number if you have one.',
    links: [],
  },
  {
    slug: 'project-four',
    title: 'Project Four',
    tagline: 'Placeholder: one sentence on what this project is and who it is for.',
    year: 2023,
    status: 'complete',
    featured: false,
    tags: ['Skill A', 'Skill B'],
    stack: ['Tool one', 'Tool two', 'Tool three'],
    problem: 'Placeholder: describe the problem, and why it was worth solving.',
    approach: [
      'Placeholder: the first thing you did, and why you did it that way.',
      'Placeholder: the main thing you built, and how it works.',
      'Placeholder: how you tested it or got it in front of people.',
    ],
    result: 'Placeholder: what came out of it, with a number if you have one.',
    links: [],
  },
];
