import type { Locale } from '../types';
import { STORIES, type Story } from './content';
import { generatedBooks } from './generated-books';

/** Any decodable book by id: hand-written first, then generated ones (ids start with "gen-"). */
export function decodableById(id: string | undefined): Story | null {
  if (!id) return null;
  const hand = STORIES.find((s) => s.id === id);
  if (hand) return hand;
  const m = /^gen-(\w+)-/.exec(id);
  if (!m) return null;
  const locale = ({ en: 'en-US', fr: 'fr-FR', es: 'es-ES', pt: 'pt-BR' } as Record<string, Locale>)[m[1]!];
  return locale ? (generatedBooks(locale).find((s) => s.id === id) ?? null) : null;
}
