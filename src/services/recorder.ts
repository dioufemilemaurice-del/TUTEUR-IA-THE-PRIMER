import { AudioModule, createAudioPlayer, RecordingPresets, useAudioRecorder, type AudioPlayer } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { MAX_SECONDS } from '@/core/media/recordings';

/**
 * Local voice recordings (D-067). The file stays on this device: in the app's
 * document folder on phones, in this browser's IndexedDB on the web. Nothing
 * here uploads anything.
 */
const native = Platform.OS === 'ios' || Platform.OS === 'android';
const dir = () => new Directory(Paths.document, 'leon-voice');
const DB = 'leon-voice';

function idb(): Promise<IDBDatabase> {
  return new Promise((ok, ko) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('clips');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}
async function idbDo<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await idb();
  return new Promise((ok, ko) => {
    const tx = db.transaction('clips', mode);
    const req = f(tx.objectStore('clips'));
    req.onsuccess = () => ok(req.result);
    req.onerror = () => ko(req.error);
  });
}

async function keep(id: string, uri: string): Promise<boolean> {
  try {
    if (native) {
      if (!dir().exists) dir().create({ intermediates: true });
      new File(uri).move(new File(dir(), `${id}.m4a`));
      return true;
    }
    if (typeof indexedDB === 'undefined') return false;
    const blob = await (await fetch(uri)).blob();
    await idbDo('readwrite', (s) => s.put(blob, id));
    return true;
  } catch {
    return false;
  }
}

export async function deleteClip(id: string): Promise<void> {
  try {
    if (native) {
      const f = new File(dir(), `${id}.m4a`);
      if (f.exists) f.delete();
    } else if (typeof indexedDB !== 'undefined') await idbDo('readwrite', (s) => s.delete(id));
  } catch {
    // Already gone.
  }
}

/** Delete every clip on this device (used with "erase all data"). */
export async function deleteAllClips(): Promise<void> {
  try {
    if (native) {
      if (dir().exists) dir().delete();
    } else if (typeof indexedDB !== 'undefined') await idbDo('readwrite', (s) => s.clear());
  } catch {
    // Nothing to delete.
  }
}

let player: AudioPlayer | null = null;
let webUrl: string | null = null;
export async function playClip(id: string): Promise<boolean> {
  try {
    player?.remove();
    if (webUrl) URL.revokeObjectURL(webUrl);
    webUrl = null;
    let uri: string | null = null;
    if (native) {
      const f = new File(dir(), `${id}.m4a`);
      uri = f.exists ? f.uri : null;
    } else if (typeof indexedDB !== 'undefined') {
      const blob = await idbDo<Blob | undefined>('readonly', (s) => s.get(id) as IDBRequest<Blob | undefined>);
      if (blob) uri = webUrl = URL.createObjectURL(blob);
    }
    if (!uri) return false;
    player = createAudioPlayer(uri);
    player.play();
    return true;
  } catch {
    return false;
  }
}

/** Record up to MAX_SECONDS; `stop` keeps the clip under `id` and returns its length in seconds (null when not kept). */
export function useVoiceNote() {
  const recorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);
  const [recording, setRecording] = useState(false);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useCallback(async (): Promise<boolean> => {
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) return false;
      await recorder.prepareToRecordAsync();
      recorder.record();
      startedAt.current = Date.now();
      setRecording(true);
      timer.current = setTimeout(() => void recorder.stop().catch(() => {}), MAX_SECONDS * 1000);
      return true;
    } catch {
      return false;
    }
  }, [recorder]);
  const stop = useCallback(
    async (id: string): Promise<number | null> => {
      if (timer.current) clearTimeout(timer.current);
      setRecording(false);
      try {
        await recorder.stop();
      } catch {
        // Already stopped by the time limit.
      }
      const uri = recorder.uri;
      const seconds = Math.min(MAX_SECONDS, Math.round((Date.now() - startedAt.current) / 1000));
      if (!uri || seconds < 1) return null;
      return (await keep(id, uri)) ? seconds : null;
    },
    [recorder],
  );
  return { start, stop, recording };
}
