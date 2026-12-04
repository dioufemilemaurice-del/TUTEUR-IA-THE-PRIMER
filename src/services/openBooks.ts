import { unzipSync } from 'fflate';

import { pictureFor, type OpenBook } from '../core/library/open-books';

/**
 * Pictures for the shared-reading books. African Storybook / Pratham pictures
 * are plain image URLs (global-asp image banks on GitHub). Global Digital
 * Library pictures live inside the book's ePUB: it is downloaded once when
 * the book is opened, kept in memory for the last two books, and each page's
 * picture is shown from it. No identifier, name or child data is sent: these
 * are anonymous requests for public files. A parent can turn book pictures
 * off (Parents → Settings); books still work without them.
 */

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function toBase64(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | (bytes[i + 1]! << 8) | bytes[i + 2]!;
    out += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]! + B64[(n >> 6) & 63]! + B64[n & 63]!;
  }
  const rest = bytes.length - i;
  if (rest === 1) {
    const n = bytes[i]! << 16;
    out += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]! + '==';
  } else if (rest === 2) {
    const n = (bytes[i]! << 16) | (bytes[i + 1]! << 8);
    out += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]! + B64[(n >> 6) & 63]! + '=';
  }
  return out;
}

/** Where pictures are kept on the phone (D-055); set by the UI so this module stays testable. */
export interface PictureStore {
  cached(bookId: string, page: number): string | null;
  keep(bookId: string, page: number, from: { url: string } | { bytes: Uint8Array }): void;
}
let kept: PictureStore | null = null;
export function setPictureStore(s: PictureStore | null) {
  kept = s;
}

const epubs = new Map<string, Promise<Record<string, Uint8Array> | null>>();
function loadEpub(url: string) {
  let p = epubs.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((buf) => unzipSync(new Uint8Array(buf), { filter: (f) => /\.(jpe?g|png)$/i.test(f.name) }))
      .catch(() => null);
    epubs.set(url, p);
    // Keep only the two most recent books in memory.
    while (epubs.size > 2) epubs.delete(epubs.keys().next().value!);
  }
  return p;
}

/** A URI the Image component can show for this page (or null: show Leon's own picture instead). */
export async function pictureUri(book: OpenBook, page: number): Promise<string | null> {
  const src = pictureFor(book, page);
  if (!src) return null;
  // A copy kept on the phone (D-055) works without a connection.
  const local = kept?.cached(book.id, page);
  if (local) return local;
  if (src.kind === 'url') {
    kept?.keep(book.id, page, { url: src.url });
    return src.url;
  }
  const files = await loadEpub(src.epub);
  const key = files && Object.keys(files).find((k) => k.endsWith('/' + src.file) || k === src.file);
  if (!files || !key) return null;
  kept?.keep(book.id, page, { bytes: files[key]! });
  const mime = /\.png$/i.test(key) ? 'image/png' : 'image/jpeg';
  return `data:${mime};base64,${toBase64(files[key]!)}`;
}
