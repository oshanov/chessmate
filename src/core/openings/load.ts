import type { BookData } from './types';

let pending: Promise<BookData> | null = null;

/**
 * Loads the opening book (≈ 0.9 MB of JSON, ≈ 120 KB gzipped) once, on first use, as its own chunk on the web.
 * A failed load is retried on the next call.
 */
export function loadBook(): Promise<BookData> {
  pending ??= import('./book.json')
    .then((m) => (m.default ?? m) as unknown as BookData)
    .catch((err: unknown) => {
      pending = null;
      throw err;
    });
  return pending;
}
