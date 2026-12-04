import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Book pictures kept on the phone (D-055), so a book read once can be read
 * again without a connection: the last 30 books opened, a few MB each, in the
 * app's own documents folder. Public pictures only; no child data. Erasing
 * all LEON data also empties this folder (it shows which books were read).
 * On the web the browser's own cache does this job.
 */
const MAX_BOOKS = 30;
/** Never more than this on the phone, whatever the number of books. */
const MAX_BYTES = 150 * 1024 * 1024;
const native = Platform.OS === 'ios' || Platform.OS === 'android';
const root = () => new Directory(Paths.document, 'leon-books');
const safe = (s: string) => s.replace(/[^a-zA-Z0-9._-]/g, '_');
const fileFor = (bookId: string, page: number) => new File(root(), safe(bookId), `${page < 0 ? 'cover' : page}.img`);

/** The stored copy, if this page was kept. */
export function cachedPicture(bookId: string, page: number): string | null {
  if (!native) return null;
  try {
    const f = fileFor(bookId, page);
    return f.exists ? f.uri : null;
  } catch {
    return null;
  }
}

const bytesOf = (d: Directory) => d.list().reduce((a, f) => a + (f instanceof File ? (f.size ?? 0) : 0), 0);
function shelves() {
  if (!root().exists) return [];
  return root()
    .list()
    .filter((d): d is Directory => d instanceof Directory)
    .map((d) => ({ d, t: d.info().modificationTime ?? 0, bytes: bytesOf(d) }))
    .sort((a, b) => a.t - b.t);
}

function makeRoom(bookId: string) {
  const dir = new Directory(root(), safe(bookId));
  if (dir.exists) return dir;
  if (!root().exists) root().create({ intermediates: true });
  const books = shelves();
  let total = books.reduce((a, b) => a + b.bytes, 0);
  // Oldest first, until there is room for one more book under both limits.
  for (const [i, b] of books.entries()) {
    if (books.length - i < MAX_BOOKS && total < MAX_BYTES * 0.9) break;
    b.d.delete();
    total -= b.bytes;
  }
  dir.create({ intermediates: true });
  return dir;
}

/** What is kept, for the parent space (null on the web). */
export function bookCacheUsage(): { books: number; bytes: number } | null {
  if (!native) return null;
  try {
    const list = shelves();
    return { books: list.length, bytes: list.reduce((a, b) => a + b.bytes, 0) };
  } catch {
    return { books: 0, bytes: 0 };
  }
}

/** Keeps a downloaded picture for next time (in the background; failures are ignored). */
export function keepPicture(bookId: string, page: number, from: { url: string } | { bytes: Uint8Array }): void {
  if (!native || cachedPicture(bookId, page)) return;
  void (async () => {
    try {
      makeRoom(bookId);
      const target = fileFor(bookId, page);
      if ('bytes' in from) target.write(from.bytes);
      else await File.downloadFileAsync(from.url, target);
    } catch {
      // Offline, full disk, or the file appeared meanwhile: the picture just loads from the network next time.
    }
  })();
}

/** Empties the folder (part of "erase all LEON data"). */
export function clearBookCache(): void {
  if (!native) return;
  try {
    if (root().exists) root().delete();
  } catch {
    // Nothing to remove.
  }
}
