import type { CanvasAction } from '@/core/canvas/actions';
import type { PictureId } from '@/core/curriculum/content';

/** Canvas scene graph: the visual state the teacher controls. Pure reducer. */

export type SceneElement =
  | { kind: 'objects'; id: string; object: 'apple' | 'star' | 'block'; count: number; group: 'left' | 'right' | 'center'; draggable: boolean; pulse: number; arrive: number }
  | { kind: 'number-line'; id: string; min: number; max: number; start: number; hops: number; progress: number }
  | { kind: 'letter'; id: string; grapheme: string; picture?: PictureId }
  | { kind: 'word'; id: string; graphemes: string[]; picture?: PictureId; split: boolean; highlight: number; blended: boolean }
  | { kind: 'story'; id: string; storyId: string; page: number };

export interface Scene {
  elements: SceneElement[];
  /** Bumps whenever the scene is cleared, so primitives re-run their entrance. */
  epoch: number;
}

export const EMPTY_SCENE: Scene = { elements: [], epoch: 0 };

const upsert = (scene: Scene, el: SceneElement): Scene => ({
  ...scene,
  elements: [...scene.elements.filter((e) => e.id !== el.id), el],
});

const patch = (scene: Scene, id: string, fn: (e: SceneElement) => SceneElement): Scene => ({
  ...scene,
  elements: scene.elements.map((e) => (e.id === id ? fn(e) : e)),
});

export function reduceScene(scene: Scene, a: CanvasAction): Scene {
  switch (a.type) {
    case 'clear_scene':
      return { elements: [], epoch: scene.epoch + 1 };
    case 'show_objects':
      return upsert(scene, { kind: 'objects', id: a.id, object: a.object, count: a.count, group: a.group, draggable: a.draggable, pulse: 0, arrive: 0 });
    case 'animate_objects':
      return patch(scene, a.id, (e) => (e.kind === 'objects' ? (a.animation === 'arrive' ? { ...e, arrive: e.arrive + 1 } : { ...e, pulse: e.pulse + 1 }) : e));
    case 'group_objects': {
      const parts = scene.elements.filter((e): e is Extract<SceneElement, { kind: 'objects' }> => e.kind === 'objects' && a.ids.includes(e.id));
      if (parts.length === 0) return scene;
      const merged: SceneElement = { kind: 'objects', id: a.into, object: parts[0]!.object, count: parts.reduce((s, p) => s + p.count, 0), group: 'center', draggable: false, pulse: 0, arrive: 1 };
      return { ...scene, elements: [...scene.elements.filter((e) => !a.ids.includes(e.id)), merged] };
    }
    case 'show_number_line':
      return upsert(scene, { kind: 'number-line', id: a.id, min: a.min, max: a.max, start: a.start ?? a.min, hops: a.hops ?? 0, progress: 0 });
    case 'show_letter':
      return upsert(scene, { kind: 'letter', id: a.id, grapheme: a.grapheme, picture: a.picture });
    case 'show_word':
      return upsert(scene, { kind: 'word', id: a.id, graphemes: a.graphemes, picture: a.picture, split: a.split, highlight: -1, blended: !a.split });
    case 'highlight_grapheme':
      return patch(scene, a.wordId, (e) => (e.kind === 'word' ? { ...e, highlight: a.index } : e));
    case 'blend_phonemes':
      return patch(scene, a.wordId, (e) => (e.kind === 'word' ? { ...e, blended: true, highlight: -1 } : e));
    case 'display_story':
      return upsert(scene, { kind: 'story', id: 'story', storyId: a.storyId, page: a.page });
    default:
      return scene;
  }
}
