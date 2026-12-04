import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import type { TuneId } from '@/core/audio/music';
import type { SoundId } from '@/core/audio/synth';

/**
 * Sound effects. The files are rendered from src/core/audio/synth.ts (original,
 * synthesised). Playback is local; nothing is recorded or sent. Respects the
 * household "sound" setting (setSfxMuted) and the phone's silent switch on iOS.
 */
const SOURCES: Record<SoundId, number> = {
  tap: require('../../assets/sounds/tap.wav'),
  pop: require('../../assets/sounds/pop.wav'),
  chime: require('../../assets/sounds/chime.wav'),
  tryAgain: require('../../assets/sounds/tryAgain.wav'),
  sparkle: require('../../assets/sounds/sparkle.wav'),
  spark: require('../../assets/sounds/spark.wav'),
  fanfare: require('../../assets/sounds/fanfare.wav'),
  page: require('../../assets/sounds/page.wav'),
  whoosh: require('../../assets/sounds/whoosh.wav'),
  count: require('../../assets/sounds/count.wav'),
};

let muted = false;
let configured = false;
const players = new Map<SoundId, AudioPlayer>();

export function setSfxMuted(m: boolean) {
  muted = m;
}

function player(id: SoundId): AudioPlayer | null {
  try {
    if (!configured) {
      configured = true;
      // Mix with other audio (Leon's voice keeps talking over a chime).
      void setAudioModeAsync({ interruptionMode: 'mixWithOthers', playsInSilentMode: false }).catch(() => {});
    }
    let p = players.get(id);
    if (!p) {
      p = createAudioPlayer(SOURCES[id]);
      p.volume = id === 'tap' || id === 'count' ? 0.5 : 0.8;
      players.set(id, p);
    }
    return p;
  } catch {
    return null;
  }
}

/** Fire-and-forget. Never throws; a device without audio just stays quiet. */
export function playSfx(id: SoundId) {
  if (muted) return;
  const p = player(id);
  if (!p) return;
  try {
    void p.seekTo(0).catch(() => {});
    p.play();
  } catch {
    // ignore: sound is decoration, never required to learn
  }
}

/** Warm the players for the sounds a lesson uses, so the first chime is on time. */
export function preloadSfx(ids: SoundId[] = ['tap', 'pop', 'chime', 'tryAgain', 'count']) {
  if (muted) return;
  for (const id of ids) player(id);
}

/* ---------- Backing tunes for Leon's songs (D-026) ---------- */

const TUNES: Record<TuneId, number> = {
  bounce: require('../../assets/sounds/music-bounce.wav'),
  march: require('../../assets/sounds/music-march.wav'),
  lullaby: require('../../assets/sounds/music-lullaby.wav'),
};

let music: AudioPlayer | null = null;

/** Loops a tune quietly under Leon's voice. Respects the sound setting. */
export function playMusic(id: TuneId) {
  stopMusic();
  if (muted) return;
  try {
    player('tap'); // makes sure the audio mode is set
    music = createAudioPlayer(TUNES[id]);
    music.loop = true;
    music.volume = 0.45;
    music.play();
  } catch {
    music = null;
  }
}

export function stopMusic() {
  try {
    music?.pause();
    music?.remove();
  } catch {
    // ignore
  }
  music = null;
}
