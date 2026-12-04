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

function makeRoom(bookId: string) {
  const dir = new Directory(root(), safe(bookId));
  if (dir.exists) return dir;
  if (!root().exists) root().create({ intermediates: true });
  const books = root()
    .list()
    .filter((d): d is Directory => d instanceof Directory)
    .map((d) => ({ d, t: d.info().modificationTime ?? 0 }))
    .sort((a, b) => a.t - b.t);
  for (const { d } of books.slice(0, Math.max(0, books.length - (MAX_BOOKS - 1)))) d.delete();
  dir.create({ intermediates: true });
  return dir;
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
