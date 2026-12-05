import React from 'react';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { SpriteArt, type SpriteProps } from './sprites';

/**
 * Turns a world sprite into a plain SVG string, for printing (parent export):
 * the same drawing as on screen, without a renderer. Sprites are pure
 * function components (no hooks), so their element tree is walked and each
 * react-native-svg primitive is written as its SVG tag.
 */
const TAGS = new Map<unknown, string>([
  [Circle, 'circle'],
  [Ellipse, 'ellipse'],
  [G, 'g'],
  [Path, 'path'],
  [Polygon, 'polygon'],
  [Rect, 'rect'],
  [SvgText, 'text'],
  [Defs, 'defs'],
  [LinearGradient, 'linearGradient'],
  [Stop, 'stop'],
]);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const KEEP_CASE = new Set(['viewBox', 'gradientTransform', 'x1', 'x2', 'y1', 'y2']);
const attr = (k: string) => (KEEP_CASE.has(k) ? k : k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));

function walk(node: React.ReactNode, depth = 0): string {
  if (depth > 60 || node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return esc(String(node));
  if (Array.isArray(node)) return node.map((n) => walk(n, depth + 1)).join('');
  if (!React.isValidElement(node)) return '';
  const el = node as React.ReactElement<Record<string, unknown> & { children?: React.ReactNode }>;
  if (el.type === React.Fragment) return walk(el.props.children, depth + 1);
  const tag = TAGS.get(el.type);
  if (tag) {
    const attrs = Object.entries(el.props)
      .filter(([k, v]) => k !== 'children' && v !== undefined && v !== null && typeof v !== 'function' && typeof v !== 'object')
      .map(([k, v]) => ` ${attr(k)}="${esc(String(v))}"`)
      .join('');
    return `<${tag}${attrs}>${walk(el.props.children, depth + 1)}</${tag}>`;
  }
  if (typeof el.type === 'function') return walk((el.type as (p: unknown) => React.ReactNode)(el.props), depth + 1);
  return '';
}

export function spriteSvg(props: SpriteProps, size = 96): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${walk(<SpriteArt {...props} />)}</svg>`;
}
