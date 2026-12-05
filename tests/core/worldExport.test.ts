import { describe, expect, it } from 'vitest';

import { projectSummaryPrint, worldBookPrint, worldPicturePrint } from '../../src/core/parent/worldExport';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';
import { act, starterWorld, type WorldState } from '../../src/core/world/engine';
import { worldBook } from '../../src/core/world/story';

const NOW = new Date(2026, 11, 10, 17, 0);
const art = (s: { id: string; label?: string }) => `<svg data-sprite="${s.id}"></svg>`;
const must = (r: ReturnType<typeof act>): WorldState => {
  if (!r.ok) throw new Error(r.reason);
  return r.world;
};

describe('parent exports of the world', () => {
  it('the world picture draws every place that has something, with escaped labels', () => {
    let w = starterWorld(NOW);
    w = must(act(w, { t: 'write', id: 'w3', text: 'ami' }, NOW));
    w = { ...w, entities: { ...w.entities, w3: { ...w.entities.w3!, label: '<b>x</b>' } } };
    const html = worldPicturePrint(w, 'fr-FR', art);
    expect(html).toContain('Mon jardin');
    expect(html).toContain('data-sprite="apple-tree"');
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(html).not.toContain('<b>x</b>');
  });

  it('the world book prints its pages with the child’s things', () => {
    let w = starterWorld(NOW);
    w = must(act(w, { t: 'write', id: 'w3', text: 'ami' }, NOW));
    const b = worldBook(w, 'fr-FR', NOW, { teacherName: 'Léon' })!;
    const html = worldBookPrint(b, art);
    expect(html).toContain('sans IA');
    expect(html).toContain('data-sprite="sign"');
    expect(html).toContain('« ami »');
  });

  it('the summary tells only what happened, and prints no name', async () => {
    const store = new MemoryStore(new MemoryMap(), () => NOW);
    const m = await store.createLearner({ displayName: 'Ada', ageBand: '4-5', locale: 'fr-FR' });
    const w = { ...starterWorld(NOW), done: [{ id: 'x', template: 'gather', skillId: 'math.count.to5', at: NOW.toISOString(), outcome: 'independent' as const }] };
    const html = projectSummaryPrint(m, w, 'fr-FR', (id) => `skill:${id}`, NOW);
    expect(html).toContain('Amis aidés');
    expect(html).toContain('1 (1 sans aide)');
    expect(html).toContain('skill:math.count.to5');
    expect(html).not.toContain('Ada');
  });
});
