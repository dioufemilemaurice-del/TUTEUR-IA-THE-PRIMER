import type { LearnerMemory, MemoryFact } from '../memory/schema';
import type { Provenance } from '../types';
import { THEMES, type L4, type Theme } from './catalog';

/**
 * Personalisation by interest (D-076). An interest is a memory fact with
 * provenance: chosen by the child ('learner') or a grown-up ('parent'). It
 * changes the objects, friends and projects Leon offers, never the learning
 * goals. Nothing is inferred by a model.
 */

const PREFIX = 'interest:';

export function interestsOf(m: LearnerMemory): Theme[] {
  return m.interests
    .filter((f) => !f.retractedAt && f.id.startsWith(PREFIX))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((f) => f.value as Theme)
    .filter((t) => THEMES.includes(t));
}

/** The theme the world uses: the latest interest chosen, else nature. */
export const themeOf = (m: LearnerMemory): Theme => interestsOf(m)[0] ?? 'nature';

export function setInterest(m: LearnerMemory, theme: Theme, by: Extract<Provenance, 'learner' | 'parent'>, now: Date): LearnerMemory {
  const id = `${PREFIX}${theme}`;
  const iso = now.toISOString();
  const old = m.interests.find((f) => f.id === id);
  const fact: MemoryFact = old
    ? { ...old, provenance: by, updatedAt: iso, retractedAt: undefined, history: [{ value: old.value, provenance: old.provenance, at: iso, reason: 'chosen again' }, ...old.history].slice(0, 10) }
    : { id, value: theme, provenance: by, confidence: 1, createdAt: iso, updatedAt: iso, history: [] };
  return { ...m, interests: [fact, ...m.interests.filter((f) => f.id !== id)], audit: [...m.audit, { at: iso, action: 'interest', detail: `${theme} by ${by}` }] };
}

export function dropInterest(m: LearnerMemory, theme: Theme, now: Date): LearnerMemory {
  const iso = now.toISOString();
  return { ...m, interests: m.interests.map((f) => (f.id === `${PREFIX}${theme}` ? { ...f, retractedAt: iso } : f)), audit: [...m.audit, { at: iso, action: 'interest-removed', detail: theme }] };
}

export const THEME_NAMES: Record<Theme, L4> = {
  nature: { en: 'Nature', fr: 'La nature', es: 'La naturaleza', pt: 'A natureza' },
  dinosaurs: { en: 'Dinosaurs', fr: 'Les dinosaures', es: 'Los dinosaurios', pt: 'Os dinossauros' },
  castles: { en: 'Castles', fr: 'Les châteaux', es: 'Los castillos', pt: 'Os castelos' },
  space: { en: 'Space', fr: 'L’espace', es: 'El espacio', pt: 'O espaço' },
  sea: { en: 'The sea', fr: 'La mer', es: 'El mar', pt: 'O mar' },
  vehicles: { en: 'Vehicles', fr: 'Les véhicules', es: 'Los vehículos', pt: 'Os veículos' },
};
