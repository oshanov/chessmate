import type { BookData } from './types';

let pending: Promise<BookData> | null = null;

/**
 * Loads the opening book (≈ 0.9 MB of JSON, ≈ 145 KB gzipped) once, on first use, as its own chunk on the web.
 * A failed load is retried on the next call.
 */
export function loadBook(): Promise<BookData> {
  // The JSON file must not share its base name with a source file in this folder (it used to be `book.json`
  // next to `book.ts`): Metro's dev server names lazy bundles without the extension and then served `book.ts`.
  pending ??= import('./opening-book.json')
    .then((m) => (m.default ?? m) as unknown as BookData)
    .catch((err: unknown) => {
      pending = null;
      throw err;
    });
  return pending;
}
