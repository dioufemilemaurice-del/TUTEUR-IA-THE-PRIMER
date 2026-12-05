import { act, basketOf, freeSlot, type WorldState } from './engine';

/**
 * The first creation (directive §19, steps 6–7; D-083): right after the first
 * lesson the child plants a first flower in their garden with Leon. It is an
 * ordinary world action, so it stays, grows on the next days and can be
 * found again. Returns null when there is no room (nothing is forced).
 */
export function plantFirstFlower(w: WorldState, now: Date): { world: WorldState; id: string } | null {
  // A spot in view near the middle of the garden, else the first free one.
  const slot = [7, 3, 10, 11].find((x) => !Object.values(w.entities).some((e) => e.zone === 'garden' && e.slot === x && !e.in)) ?? freeSlot(w, 'garden');
  if (slot === null) return null;
  const took = act(w, { t: 'take-supply', kind: 'flower-seed', zone: 'garden' }, now);
  if (!took.ok) return null;
  const seed = basketOf(took.world).filter((e) => e.kind === 'flower-seed').at(-1)!;
  const planted = act(took.world, { t: 'plant', id: seed.id, zone: 'garden', slot }, now);
  if (!planted.ok) return null;
  const plant = Object.values(planted.world.entities).find((e) => e.zone === 'garden' && e.slot === slot)!;
  const watered = act(planted.world, { t: 'water', id: plant.id }, now);
  return { world: watered.ok ? watered.world : planted.world, id: plant.id };
}
