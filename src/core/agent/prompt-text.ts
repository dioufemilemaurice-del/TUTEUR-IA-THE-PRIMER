/**
 * Prompts can hide the answer from the subtitle while still speaking it:
 * `Find the word [[the]].` is spoken "Find the word the." and shown
 * "Find the word 🔊." Used where showing the word would let the child match
 * shapes instead of reading (heart words).
 */
export const spokenText = (t: string) => t.replace(/\[\[([^\]]+)\]\]/g, '$1');
export const shownText = (t: string) => t.replace(/\[\[([^\]]+)\]\]/g, '🔊');
