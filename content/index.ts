import type { Content } from '../src/content/schema';
import { profile } from './profile';
import { experience } from './experience';
import { education } from './education';
import { projects } from './projects';
import { skills } from './skills';

export const content: Content = { profile, experience, education, projects, skills };
