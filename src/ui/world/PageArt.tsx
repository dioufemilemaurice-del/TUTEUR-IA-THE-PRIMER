import React from 'react';

import type { StoryPage } from '@/core/curriculum/content';
import { useLeon } from '@/state/LeonContext';
import { Picture } from '@/ui/illustrations';
import { SpriteIcon } from './sprites';

/** A book page's picture: the child's own world object when the page has one (world books), else the book picture. */
export function PageArt({ page, size }: { page: StoryPage; size: number }) {
  const { learner } = useLeon();
  if (!page.sprite) return <Picture id={page.picture} size={size} />;
  const drawing = page.sprite.drawingId ? (learner?.drawings ?? []).find((d) => d.id === page.sprite!.drawingId) : undefined;
  return <SpriteIcon sprite={page.sprite.id} label={page.sprite.label} drawing={drawing} size={size} full={page.sprite.id === 'stage-floor' ? 2 : 0} />;
}
