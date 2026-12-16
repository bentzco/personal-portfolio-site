import { useEffect } from 'react';
import { content } from '../../content';

export const SITE_TITLE = `${content.profile.name} · Portfolio`;

export function useDocumentTitle(page?: string): void {
  useEffect(() => {
    document.title = page ? `${page} · ${content.profile.name}` : SITE_TITLE;
  }, [page]);
}
