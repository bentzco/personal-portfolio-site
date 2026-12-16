import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { content } from '../../content';
import styles from './ContactIcons.module.css';

const ICONS = {
  email: (
    <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="m3.6 7 8.4 6.2L20.4 7" strokeLinecap="round" />
    </g>
  ),
  linkedin: (
    <path
      fill="currentColor"
      d="M5 3.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM3.3 9h3.4v11.5H3.3V9Zm5.6 0h3.2v1.6c.5-.9 1.7-1.9 3.5-1.9 3.7 0 4.4 2.4 4.4 5.6v6.2h-3.4V15c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.6H8.9V9Z"
    />
  ),
  github: (
    <path
      fill="currentColor"
      d="M12 2.5a9.5 9.5 0 0 0-3 18.5c.5.1.7-.2.7-.5v-1.7c-2.7.6-3.2-1.2-3.2-1.2-.4-1.1-1-1.4-1-1.4-.9-.6 0-.6 0-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1 2.8.8.1-.6.4-1 .6-1.3-2.1-.2-4.3-1-4.3-4.7 0-1 .4-1.9 1-2.5-.1-.3-.4-1.3.1-2.6 0 0 .8-.3 2.6 1a9 9 0 0 1 4.8 0c1.8-1.3 2.6-1 2.6-1 .5 1.3.2 2.3.1 2.6.6.6 1 1.5 1 2.5 0 3.7-2.2 4.5-4.4 4.7.4.3.7.9.7 1.8v2.6c0 .3.2.6.7.5A9.5 9.5 0 0 0 12 2.5Z"
    />
  ),
  link: (
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"
    />
  ),
  resume: (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 3h8l4.5 4.5V21H6V3Z" />
      <path d="M13.5 3v5h5M9 12.5h6.5M9 16.5h6.5" />
    </g>
  ),
} satisfies Record<string, ReactNode>;

function iconFor(href: string): ReactNode {
  if (/linkedin\.com/i.test(href)) return ICONS.linkedin;
  if (/github\.com/i.test(href)) return ICONS.github;
  return ICONS.link;
}

/** Ways to get in touch, as a row of icons. New entries in `profile.links` show up by themselves. */
export function ContactIcons() {
  const { email, links } = content.profile;
  return (
    <ul role="list" className={styles.list} aria-label="Contact">
      <li>
        <a href={`mailto:${email}`} title={`Email ${email}`}>
          <Icon>{ICONS.email}</Icon>
          <span className="visually-hidden">Email {email}</span>
        </a>
      </li>
      {links.map((l) => (
        <li key={l.href}>
          <a href={l.href} target="_blank" rel="noreferrer" title={l.label}>
            <Icon>{iconFor(l.href)}</Icon>
            <span className="visually-hidden">{l.label} (opens in a new tab)</span>
          </a>
        </li>
      ))}
      <li>
        <Link to="/resume" title="Resume">
          <Icon>{ICONS.resume}</Icon>
          <span className="visually-hidden">Resume</span>
        </Link>
      </li>
    </ul>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}
