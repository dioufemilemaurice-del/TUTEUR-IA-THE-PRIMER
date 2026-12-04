import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { PictureId } from '@/core/curriculum/content';

/**
 * LEON original illustration set. One shared grammar so every picture reads as
 * part of the same world: flat base shape, one darker shade plane on the
 * lower-right, one light edge on the upper-left, and a soft ground shadow.
 * All drawings are original to this project.
 */

const Shadow = ({ rx = 30 }: { rx?: number }) => <Ellipse cx={50} cy={91} rx={rx} ry={4.5} fill="#1F2A56" opacity={0.12} />;

const drawings: Record<PictureId, React.ReactNode> = {
  apple: (
    <G>
      <Shadow rx={26} />
      <Path d="M50 30c-8-6-26-6-30 12-4 18 8 42 22 44 4 1 6-1 8-1s4 2 8 1c14-2 26-26 22-44-4-18-22-18-30-12z" fill="#F0534A" />
      <Path d="M76 44c2 18-8 38-22 40 10-6 18-22 16-38z" fill="#C93A35" />
      <Path d="M30 40c2-6 8-9 13-8-5 3-9 8-10 14z" fill="#FFFFFF" opacity={0.55} />
      <Path d="M50 30c0-8 2-14 6-18" stroke="#6B4423" strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M54 20c6-8 16-8 20-4-6 6-14 7-20 4z" fill="#5BB06C" />
    </G>
  ),
  moon: (
    <G>
      <Circle cx={50} cy={48} r={36} fill="#22306A" />
      <Path d="M58 20a28 28 0 1 0 14 50A32 32 0 0 1 58 20z" fill="#FFD66B" />
      <Path d="M58 20a28 28 0 0 0-14 4 30 30 0 0 1 10 2z" fill="#FFFFFF" opacity={0.5} />
      <Circle cx={46} cy={46} r={4} fill="#F2B544" />
      <Circle cx={54} cy={62} r={3} fill="#F2B544" />
      <Circle cx={78} cy={28} r={2} fill="#FFFFFF" />
      <Circle cx={26} cy={30} r={1.6} fill="#FFFFFF" />
      <Circle cx={74} cy={70} r={1.4} fill="#FFFFFF" />
    </G>
  ),
  sun: (
    <G>
      {Array.from({ length: 10 }, (_, i) => (
        <Rect key={i} x={47} y={6} width={6} height={14} rx={3} fill="#FFB938" transform={`rotate(${i * 36} 50 50)`} />
      ))}
      <Circle cx={50} cy={50} r={25} fill="#FFC93F" />
      <Path d="M68 38a25 25 0 0 1-30 34 25 25 0 0 0 30-34z" fill="#F29A12" />
      <Path d="M34 42a18 18 0 0 1 12-12" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" opacity={0.7} fill="none" />
      <Circle cx={42} cy={50} r={2.6} fill="#1F2A56" />
      <Circle cx={58} cy={50} r={2.6} fill="#1F2A56" />
      <Path d="M43 58q7 6 14 0" stroke="#1F2A56" strokeWidth={2.6} strokeLinecap="round" fill="none" />
    </G>
  ),
  top: (
    <G>
      <Shadow rx={18} />
      <Path d="M50 88 22 50h56z" fill="#2F4BB8" />
      <Path d="M50 88 64 50h14z" fill="#22388C" />
      <Ellipse cx={50} cy={50} rx={28} ry={9} fill="#FF6F61" />
      <Path d="M22 50c4-12 52-12 56 0" fill="#FFB938" />
      <Rect x={46} y={22} width={8} height={22} rx={3} fill="#6B4423" />
      <Path d="M30 46c6-5 14-6 18-6" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.6} fill="none" />
    </G>
  ),
  mat: (
    <G>
      <Shadow rx={38} />
      <Path d="M12 70 26 44h60L74 70z" fill="#FF6F61" />
      <Path d="M74 70 86 44v6L76 76H12v-6z" fill="#E2513F" />
      <Path d="M22 62 32 50M40 62l10-12M58 62l10-12" stroke="#FFD66B" strokeWidth={4} strokeLinecap="round" />
      {[16, 26, 36, 46, 56, 66].map((x) => (
        <Path key={x} d={`M${x} 76v8`} stroke="#E2513F" strokeWidth={2.4} strokeLinecap="round" />
      ))}
    </G>
  ),
  map: (
    <G>
      <Shadow rx={36} />
      <Path d="M14 26 36 20l28 8 22-6v54l-22 6-28-8-22 6z" fill="#FFE7A8" />
      <Path d="M36 20v54l28 8V28z" fill="#F7D57C" />
      <Path d="M22 62c8-4 10-14 22-12s14 14 26 6" stroke="#2F4BB8" strokeWidth={3} strokeDasharray="5 5" strokeLinecap="round" fill="none" />
      <Path d="m68 50 8 8m0-8-8 8" stroke="#FF6F61" strokeWidth={4} strokeLinecap="round" />
      <Circle cx={24} cy={36} r={5} fill="#5BB06C" />
    </G>
  ),
  pan: (
    <G>
      <Shadow rx={34} />
      <Rect x={60} y={50} width={34} height={9} rx={4.5} fill="#6B4423" transform="rotate(-8 60 50)" />
      <Ellipse cx={38} cy={58} rx={30} ry={18} fill="#3C4570" />
      <Ellipse cx={38} cy={54} rx={26} ry={12} fill="#596394" />
      <Ellipse cx={38} cy={54} rx={10} ry={5} fill="#FFFFFF" />
      <Circle cx={40} cy={54} r={4} fill="#FFC93F" />
      <Path d="M18 50c4-4 10-6 16-6" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" opacity={0.45} fill="none" />
    </G>
  ),
  pig: (
    <G>
      <Shadow rx={30} />
      <Ellipse cx={50} cy={56} rx={32} ry={28} fill="#FFAFC0" />
      <Path d="M78 50c2 20-14 34-34 34 18-6 30-18 34-34z" fill="#F28DA3" />
      <Path d="M26 34 22 18l16 8zM74 34l4-16-16 8z" fill="#F28DA3" />
      <Ellipse cx={50} cy={62} rx={13} ry={9} fill="#F28DA3" />
      <Ellipse cx={45} cy={62} rx={2.6} ry={3.6} fill="#B4566E" />
      <Ellipse cx={55} cy={62} rx={2.6} ry={3.6} fill="#B4566E" />
      <Circle cx={38} cy={46} r={3.4} fill="#1F2A56" />
      <Circle cx={62} cy={46} r={3.4} fill="#1F2A56" />
      <Path d="M30 40c2-6 8-10 14-10" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.5} fill="none" />
    </G>
  ),
  nest: (
    <G>
      <Shadow rx={34} />
      <Ellipse cx={42} cy={52} rx={8} ry={10} fill="#BFE3FF" />
      <Ellipse cx={58} cy={52} rx={8} ry={10} fill="#BFE3FF" />
      <Ellipse cx={50} cy={50} rx={8} ry={10} fill="#E9F6FF" />
      <Path d="M16 56c2 18 18 28 34 28s32-10 34-28z" fill="#B07A45" />
      <Path d="M18 60c10 6 54 6 64 0M22 70c10 5 46 5 56 0" stroke="#8A5A2E" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M70 74c-6 6-14 10-20 10 12-2 22-8 28-16z" fill="#8A5A2E" />
    </G>
  ),
  pin: (
    <G>
      <Shadow rx={16} />
      <Path d="m48 40 4 0 0 44-2 6-2-6z" fill="#9AA3C7" />
      <Circle cx={50} cy={30} r={16} fill="#FF6F61" />
      <Path d="M62 26a16 16 0 0 1-22 16 16 16 0 0 0 22-16z" fill="#E2513F" />
      <Circle cx={44} cy={24} r={5} fill="#FFFFFF" opacity={0.6} />
    </G>
  ),
  ant: (
    <G>
      <Shadow rx={34} />
      <Path d="M34 64 24 80M46 66l-4 16M58 66l4 16M68 62l10 16" stroke="#1F2A56" strokeWidth={3.4} strokeLinecap="round" />
      <Ellipse cx={74} cy={56} rx={16} ry={13} fill="#3B2F5C" />
      <Ellipse cx={50} cy={60} rx={10} ry={8} fill="#4A3C70" />
      <Circle cx={30} cy={50} r={14} fill="#4A3C70" />
      <Path d="M26 38c-4-10-2-18 4-22M34 37c2-10 8-16 14-16" stroke="#1F2A56" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Circle cx={26} cy={48} r={4.6} fill="#FFFFFF" />
      <Circle cx={25} cy={48} r={2.4} fill="#1F2A56" />
      <Path d="M24 56q5 4 10 0" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Ellipse cx={72} cy={50} rx={6} ry={3} fill="#FFFFFF" opacity={0.25} />
    </G>
  ),
  star: (
    <G>
      <Shadow rx={22} />
      <Path d="m50 10 11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="#FFC93F" />
      <Path d="m50 68 23 13-5-26 19-18-26-3z" fill="#F29A12" opacity={0.55} />
      <Path d="m40 34 10-20" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
    </G>
  ),
  block: (
    <G>
      <Shadow rx={26} />
      <Path d="M22 34 50 22l28 12v34L50 82 22 68z" fill="#2F4BB8" />
      <Path d="M50 46v36l28-14V34z" fill="#22388C" />
      <Path d="M22 34 50 46l28-12-28-12z" fill="#5C7BE6" />
      <Path d="m36 34 14 6 14-6" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" opacity={0.6} fill="none" />
    </G>
  ),
  fish: (
    <G>
      <Shadow rx={30} />
      <Path d="M76 50 92 36v28z" fill="#E2513F" />
      <Ellipse cx={46} cy={50} rx={32} ry={20} fill="#FF8A4C" />
      <Path d="M78 50c-4 14-18 22-34 20 14-4 24-10 28-22z" fill="#E2513F" />
      <Path d="M44 34c6 6 6 26 0 32" stroke="#FFD66B" strokeWidth={4} fill="none" />
      <Circle cx={26} cy={46} r={4} fill="#1F2A56" />
      <Path d="M22 38c4-4 10-6 16-6" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.5} fill="none" />
    </G>
  ),
  lama: (
    <G>
      <Shadow rx={26} />
      <Rect x={34} y={70} width={6} height={18} rx={3} fill="#D8C6A6" />
      <Rect x={58} y={70} width={6} height={18} rx={3} fill="#D8C6A6" />
      <Ellipse cx={50} cy={64} rx={24} ry={14} fill="#F4E9D4" />
      <Rect x={58} y={24} width={14} height={40} rx={7} fill="#F4E9D4" />
      <Ellipse cx={68} cy={24} rx={12} ry={9} fill="#F4E9D4" />
      <Path d="M62 16l-2-10 6 6zM72 16l2-10-6 6z" fill="#D8C6A6" />
      <Circle cx={70} cy={22} r={2.4} fill="#1F2A56" />
      <Path d="M30 60h40" stroke="#FF6F61" strokeWidth={5} strokeLinecap="round" />
      <Path d="M30 66h40" stroke="#2F4BB8" strokeWidth={3} strokeLinecap="round" />
    </G>
  ),
  pineapple: (
    <G>
      <Shadow rx={22} />
      <Path d="M50 30 40 8l10 10 4-12 4 14 10-8-8 18z" fill="#5BB06C" />
      <Ellipse cx={50} cy={60} rx={22} ry={28} fill="#FFC93F" />
      <Path d="M70 56c0 18-10 30-22 32 12-6 18-18 18-32z" fill="#F29A12" />
      <Path d="M34 44l32 32M30 60l22 22M42 36l26 26M66 44 34 76M70 58 50 80M58 36 30 64" stroke="#E08A12" strokeWidth={2} opacity={0.7} />
    </G>
  ),
  island: (
    <G>
      <Rect x={4} y={62} width={92} height={30} rx={10} fill="#8FCBF2" />
      <Ellipse cx={50} cy={66} rx={34} ry={10} fill="#FFE7A8" />
      <Path d="M52 66c-2-16 0-30 6-40" stroke="#8A5A2E" strokeWidth={5} strokeLinecap="round" fill="none" />
      <Path d="M58 26c-10-6-24-2-28 6 10-4 20-4 28-6zM58 26c8-8 22-6 26 2-10-2-18-2-26-2zM58 26c-2-10 6-16 14-16-6 4-10 10-14 16z" fill="#5BB06C" />
      <Path d="M14 78h14M60 82h18" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
    </G>
  ),
  melon: (
    <G>
      <Shadow rx={34} />
      <Path d="M12 44h76a38 38 0 0 1-76 0z" fill="#5BB06C" />
      <Path d="M17 44h66a33 33 0 0 1-66 0z" fill="#FF6F61" />
      <Path d="M83 44a33 33 0 0 1-30 33 33 33 0 0 0 26-33z" fill="#E2513F" />
      {[30, 42, 54, 66, 36, 60].map((x, i) => (
        <Ellipse key={i} cx={x} cy={i < 4 ? 54 : 64} rx={2} ry={3} fill="#1F2A56" />
      ))}
    </G>
  ),
  cat: (
    <G>
      <Shadow rx={26} />
      <Path d="M72 78c14-2 20-12 16-22" stroke="#F29A12" strokeWidth={6} strokeLinecap="round" fill="none" />
      <Ellipse cx={50} cy={68} rx={22} ry={18} fill="#FFB938" />
      <Path d="M70 62c2 14-8 24-20 24 10-4 18-12 20-24z" fill="#F29A12" />
      <Circle cx={50} cy={40} r={18} fill="#FFB938" />
      <Path d="M34 32 32 14l14 10zM66 32l2-18-14 10z" fill="#F29A12" />
      <Circle cx={43} cy={40} r={2.8} fill="#1F2A56" />
      <Circle cx={57} cy={40} r={2.8} fill="#1F2A56" />
      <Path d="M47 47l3 2 3-2" stroke="#1F2A56" strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d="M36 30c2-4 6-6 10-6" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.5} fill="none" />
    </G>
  ),
  dog: (
    <G>
      <Shadow rx={28} />
      <Ellipse cx={50} cy={68} rx={24} ry={17} fill="#C98A4B" />
      <Path d="M72 62c2 14-8 24-22 24 12-4 20-12 22-24z" fill="#A86F38" />
      <Circle cx={50} cy={40} r={19} fill="#C98A4B" />
      <Path d="M32 30c-8 4-10 18-4 24 4-6 6-14 4-24zM68 30c8 4 10 18 4 24-4-6-6-14-4-24z" fill="#8A5A2E" />
      <Ellipse cx={50} cy={48} rx={9} ry={7} fill="#F4E9D4" />
      <Ellipse cx={50} cy={45} rx={3.6} ry={2.6} fill="#1F2A56" />
      <Circle cx={43} cy={36} r={2.8} fill="#1F2A56" />
      <Circle cx={57} cy={36} r={2.8} fill="#1F2A56" />
      <Path d="M38 26c3-4 8-6 12-6" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.45} fill="none" />
    </G>
  ),
  frog: (
    <G>
      <Shadow rx={32} />
      <Ellipse cx={50} cy={62} rx={32} ry={22} fill="#7CC873" />
      <Path d="M80 58c0 16-14 26-30 26 16-4 26-12 30-26z" fill="#5BB06C" />
      <Circle cx={34} cy={38} r={10} fill="#7CC873" />
      <Circle cx={66} cy={38} r={10} fill="#7CC873" />
      <Circle cx={34} cy={37} r={5.5} fill="#FFFFFF" />
      <Circle cx={66} cy={37} r={5.5} fill="#FFFFFF" />
      <Circle cx={35} cy={38} r={3} fill="#1F2A56" />
      <Circle cx={67} cy={38} r={3} fill="#1F2A56" />
      <Path d="M36 62c8 6 20 6 28 0" stroke="#3F8F55" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M24 52c2-6 6-10 12-10" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.45} fill="none" />
    </G>
  ),
  bird: (
    <G>
      <Shadow rx={22} />
      <Path d="M44 84v-8M56 84v-8" stroke="#F29A12" strokeWidth={3} strokeLinecap="round" />
      <Ellipse cx={50} cy={56} rx={24} ry={22} fill="#5FA8E8" />
      <Path d="M72 52c2 14-8 26-22 26 12-4 20-14 22-26z" fill="#3D86C9" />
      <Ellipse cx={50} cy={64} rx={13} ry={11} fill="#E9F6FF" />
      <Path d="M58 54c10-2 18 2 20 10-8 0-16-4-20-10z" fill="#3D86C9" />
      <Path d="M30 46 18 50l12 4z" fill="#FFB938" />
      <Circle cx={38} cy={44} r={3} fill="#1F2A56" />
      <Path d="M36 36c3-4 8-6 12-6" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.5} fill="none" />
    </G>
  ),
  snail: (
    <G>
      <Shadow rx={34} />
      <Path d="M14 80c0-8 6-12 14-12h50c6 0 8 4 8 8s-2 4-6 4z" fill="#BFD98A" />
      <Path d="M22 68c-2-10 0-22-2-30" stroke="#9BBF63" strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M28 68c0-10 2-20 4-28" stroke="#9BBF63" strokeWidth={4} strokeLinecap="round" fill="none" />
      <Circle cx={20} cy={36} r={3.4} fill="#1F2A56" />
      <Circle cx={32} cy={38} r={3.4} fill="#1F2A56" />
      <Circle cx={58} cy={52} r={22} fill="#E08A5A" />
      <Path d="M80 52a22 22 0 0 1-22 22 18 18 0 0 0 16-22z" fill="#C46E43" />
      <Path d="M58 52m-14 0a14 14 0 1 0 28 0a10 10 0 1 0-20 0a6 6 0 1 0 12 0" stroke="#FFE7A8" strokeWidth={3} fill="none" strokeLinecap="round" />
    </G>
  ),
  boat: (
    <G>
      <Rect x={4} y={74} width={92} height={18} rx={8} fill="#8FCBF2" />
      <Path d="M16 64h68l-10 16H26z" fill="#FF6F61" />
      <Path d="M84 64 74 80H58l18-16z" fill="#E2513F" />
      <Path d="M50 64V16" stroke="#8A5A2E" strokeWidth={4} strokeLinecap="round" />
      <Path d="M52 18 78 58H52z" fill="#FFFFFF" />
      <Path d="M48 24 26 58h22z" fill="#FFD66B" />
      <Path d="M14 86h14M62 88h18" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
    </G>
  ),
  horse: (
    <G>
      <Shadow rx={30} />
      <Rect x={30} y={66} width={7} height={22} rx={3} fill="#8A5A2E" />
      <Rect x={60} y={66} width={7} height={22} rx={3} fill="#8A5A2E" />
      <Ellipse cx={48} cy={60} rx={26} ry={14} fill="#B07A45" />
      <Path d="M74 58c0 10-10 16-24 16 12-4 20-8 24-16z" fill="#8A5A2E" />
      <Path d="M64 52 70 22c8-4 18 2 18 12l-6 10-10-2-4 14z" fill="#B07A45" />
      <Path d="M70 22c-6 4-10 14-12 26" stroke="#5B3A1E" strokeWidth={5} strokeLinecap="round" fill="none" />
      <Path d="M22 56c-6 6-8 16-4 22" stroke="#5B3A1E" strokeWidth={5} strokeLinecap="round" fill="none" />
      <Circle cx={78} cy={30} r={2.6} fill="#1F2A56" />
    </G>
  ),
  cake: (
    <G>
      <Shadow rx={32} />
      <Rect x={18} y={50} width={64} height={34} rx={6} fill="#FFE7C2" />
      <Path d="M82 56v22c0 4-2 6-6 6H60c12-4 18-14 22-28z" fill="#F4D3A0" />
      <Path d="M18 56c6 6 10 6 16 0s10-6 16 0 10 6 16 0 10-6 16 0v-6H18z" fill="#FF8FB1" />
      <Rect x={47} y={30} width={6} height={18} rx={2} fill="#5FA8E8" />
      <Path d="M50 18c4 4 4 8 0 10-4-2-4-6 0-10z" fill="#FFB938" />
      <Circle cx={30} cy={70} r={2.4} fill="#FF6F61" />
      <Circle cx={50} cy={72} r={2.4} fill="#5BB06C" />
      <Circle cx={68} cy={68} r={2.4} fill="#2F4BB8" />
    </G>
  ),
  train: (
    <G>
      <Shadow rx={38} />
      <Rect x={12} y={44} width={46} height={32} rx={5} fill="#2F4BB8" />
      <Rect x={52} y={32} width={30} height={44} rx={5} fill="#5FA8E8" />
      <Rect x={58} y={38} width={18} height={14} rx={3} fill="#E9F6FF" />
      <Rect x={20} y={30} width={10} height={14} rx={2} fill="#1F2A56" />
      <Path d="M82 70v6H62c10-2 16-4 20-6z" fill="#3D86C9" />
      <Circle cx={24} cy={80} r={7} fill="#1F2A56" />
      <Circle cx={46} cy={80} r={7} fill="#1F2A56" />
      <Circle cx={70} cy={80} r={7} fill="#1F2A56" />
      <Circle cx={25} cy={20} r={5} fill="#E9F6FF" opacity={0.8} />
      <Circle cx={34} cy={12} r={4} fill="#E9F6FF" opacity={0.6} />
    </G>
  ),
  flower: (
    <G>
      <Shadow rx={20} />
      <Path d="M50 88V48" stroke="#5BB06C" strokeWidth={5} strokeLinecap="round" />
      <Path d="M50 72c-10-2-16-10-16-16 10 0 16 8 16 16z" fill="#5BB06C" />
      {[0, 72, 144, 216, 288].map((a) => (
        <Ellipse key={a} cx={50 + 14 * Math.cos((a * Math.PI) / 180)} cy={34 + 14 * Math.sin((a * Math.PI) / 180)} rx={10} ry={10} fill="#FF8FB1" />
      ))}
      <Circle cx={50} cy={34} r={9} fill="#FFB938" />
      <Path d="M44 30c2-3 5-4 8-4" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" opacity={0.6} fill="none" />
    </G>
  ),
  crown: (
    <G>
      <Shadow rx={30} />
      <Path d="M18 76 14 34l20 16 16-26 16 26 20-16-4 42z" fill="#FFC93F" />
      <Path d="M86 34 82 76H62c10-8 18-22 24-42z" fill="#F29A12" />
      <Rect x={18} y={72} width={64} height={10} rx={3} fill="#F29A12" />
      <Circle cx={50} cy={58} r={5} fill="#FF6F61" />
      <Circle cx={32} cy={62} r={3.6} fill="#5FA8E8" />
      <Circle cx={68} cy={62} r={3.6} fill="#5BB06C" />
      <Path d="M22 44 24 64" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.5} />
    </G>
  ),
  mouse: (
    <G>
      <Shadow rx={26} />
      <Path d="M74 74c10 2 16-4 14-12" stroke="#B9B3C9" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M22 74c0-18 14-32 32-32s24 16 22 32z" fill="#C9C3D8" />
      <Path d="M76 74H56c12-4 18-14 18-26 4 6 4 16 2 26z" fill="#A9A2BE" />
      <Circle cx={40} cy={42} r={10} fill="#C9C3D8" />
      <Circle cx={40} cy={42} r={6} fill="#FFAFC0" />
      <Circle cx={26} cy={62} r={3} fill="#1F2A56" />
      <Circle cx={18} cy={70} r={3} fill="#FF8FB1" />
      <Path d="M30 54c4-6 10-8 16-8" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.5} fill="none" />
    </G>
  ),
  turtle: (
    <G>
      <Shadow rx={34} />
      <Ellipse cx={82} cy={66} rx={10} ry={8} fill="#9BCB6A" />
      <Circle cx={85} cy={63} r={2.4} fill="#1F2A56" />
      <Ellipse cx={28} cy={80} rx={7} ry={5} fill="#9BCB6A" />
      <Ellipse cx={66} cy={80} rx={7} ry={5} fill="#9BCB6A" />
      <Path d="M16 74c0-22 16-36 34-36s34 14 34 36z" fill="#3F8F55" />
      <Path d="M84 74H60c14-6 20-18 18-30 4 8 6 18 6 30z" fill="#2E6F42" />
      <Path d="M36 50l14 8 14-8M50 58v16M30 66l20-8 20 8" stroke="#9BCB6A" strokeWidth={3} strokeLinejoin="round" fill="none" />
    </G>
  ),
  hat: (
    <G>
      <Shadow rx={36} />
      <Ellipse cx={50} cy={70} rx={40} ry={12} fill="#2F4BB8" />
      <Path d="M28 68c0-20 4-40 22-40s22 20 22 40c-14 4-30 4-44 0z" fill="#3D5FD6" />
      <Path d="M72 68c-6 2-12 3-18 3 8-6 12-22 10-40 6 8 8 22 8 37z" fill="#2F4BB8" />
      <Path d="M28 60c14 4 30 4 44 0v6c-14 4-30 4-44 0z" fill="#FFB938" />
      <Path d="M36 40c2-6 6-10 12-10" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.45} fill="none" />
    </G>
  ),
};

export function Picture({ id, size = 96 }: { id: PictureId; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityRole="image" accessibilityLabel={id}>
      {drawings[id]}
    </Svg>
  );
}

export const ILLUSTRATED: readonly PictureId[] = Object.keys(drawings) as PictureId[];
