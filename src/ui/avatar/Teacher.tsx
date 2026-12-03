import React, { useEffect, useState } from 'react';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { TeacherIdentity } from '@/core/memory/schema';
import { ACCESSORIES, HAIR_COLORS, OUTFIT_COLORS, SKIN_TONES, type Pose } from './parts';

/**
 * LEON — the teacher. A 2D, fully vector character animated with Reanimated:
 *  - continuous breathing (scale) and idle sway
 *  - randomised blinking (2.5–5.5 s)
 *  - lip-flap while speaking, synced to the speech engine's start/end events
 *  - pose-specific arms, brows, gaze and body motion
 * Rive was evaluated for richer rigging; see docs/DECISIONS.md (D-004).
 */

const ink = '#1F2A56';

type MouthShape = 'smile' | 'small' | 'open' | 'wide' | 'o' | 'flat' | 'grin';

function Mouth({ shape }: { shape: MouthShape }) {
  switch (shape) {
    case 'smile':
      return <Path d="M88 116q12 10 24 0" stroke={ink} strokeWidth={3.6} strokeLinecap="round" fill="none" />;
    case 'grin':
      return (
        <G>
          <Path d="M85 112q15 18 30 0z" fill="#7A2E3A" />
          <Path d="M89 113h22l-2 4H91z" fill="#FFFFFF" />
        </G>
      );
    case 'small':
      return <Ellipse cx={100} cy={116} rx={6} ry={4} fill="#7A2E3A" />;
    case 'open':
      return (
        <G>
          <Ellipse cx={100} cy={117} rx={9} ry={7} fill="#7A2E3A" />
          <Ellipse cx={100} cy={121} rx={5} ry={2.6} fill="#F07F8C" />
        </G>
      );
    case 'wide':
      return (
        <G>
          <Path d="M87 112q13 16 26 0z" fill="#7A2E3A" />
          <Ellipse cx={100} cy={119} rx={6} ry={2.4} fill="#F07F8C" />
        </G>
      );
    case 'o':
      return <Ellipse cx={100} cy={117} rx={5} ry={6.5} fill="#7A2E3A" />;
    case 'flat':
      return <Path d="M91 117h18" stroke={ink} strokeWidth={3.6} strokeLinecap="round" />;
  }
}

function HairBack({ style, color }: { style: number; color: (typeof HAIR_COLORS)[number] }) {
  if (style === 3)
    return <Path d="M54 92c-6 40 4 70 16 78h60c12-8 22-38 16-78-4-30-88-30-92 0z" fill={color.base} />;
  if (style === 0)
    return (
      <G fill={color.base}>
        {[[62, 70], [70, 52], [86, 42], [104, 40], [122, 46], [136, 60], [142, 78], [58, 90], [144, 96]].map(([x, y], i) => (
          <Circle key={i} cx={x} cy={y} r={17} />
        ))}
      </G>
    );
  if (style === 4)
    return (
      <G fill={color.base}>
        <Circle cx={56} cy={66} r={20} />
        <Circle cx={144} cy={66} r={20} />
      </G>
    );
  if (style === 2) return <Circle cx={100} cy={36} r={18} fill={color.base} />;
  return null;
}

function HairFront({ style, color }: { style: number; color: (typeof HAIR_COLORS)[number] }) {
  // Shared cap covers the crown of the head (top ≈ y 47) so no style looks bald.
  const cap = (fringe: string) => <Path d={`M59 96C55 32 145 32 141 96${fringe}z`} fill={color.base} />;
  switch (style) {
    case 0:
      return (
        <G>
          {cap('C134 76 120 70 108 72 100 64 86 66 78 72 70 74 64 82 59 96')}
          <Path d="M76 58c8-6 18-8 28-6" stroke={color.shine} strokeWidth={4} strokeLinecap="round" fill="none" />
        </G>
      );
    case 1:
      return (
        <G>
          {cap('C136 80 126 72 112 70 102 64 82 66 72 74 64 80 61 88 59 96')}
          <Path d="M80 56c10-4 22-4 30 0" stroke={color.shine} strokeWidth={4} strokeLinecap="round" fill="none" />
        </G>
      );
    case 2:
      return (
        <G>
          {cap('C134 74 118 66 100 66 82 66 66 74 59 96')}
          <Path d="M86 52c8-3 18-3 26 1" stroke={color.shine} strokeWidth={4} strokeLinecap="round" fill="none" />
        </G>
      );
    case 3:
      return (
        <G>
          {cap('C138 82 128 68 112 66 104 76 82 84 59 96')}
          <Path d="M114 56c8 4 14 10 16 18" stroke={color.shine} strokeWidth={4} strokeLinecap="round" fill="none" />
        </G>
      );
    case 4:
      return (
        <G>
          {cap('C132 76 118 70 100 70 82 70 68 76 59 96')}
          <Path d="M82 54c6-4 14-5 20-4" stroke={color.shine} strokeWidth={4} strokeLinecap="round" fill="none" />
        </G>
      );
    default:
      return <Path d="M62 86C60 40 140 40 138 86 120 70 80 70 62 86z" fill={color.base} opacity={0.3} />;
  }
}

function Accessory({ id }: { id: number }) {
  switch (ACCESSORIES[id]) {
    case 'Round glasses':
      return (
        <G stroke={ink} strokeWidth={3} fill="#FFFFFF" fillOpacity={0.18}>
          <Circle cx={84} cy={96} r={12} />
          <Circle cx={116} cy={96} r={12} />
          <Path d="M96 96h8" fill="none" />
        </G>
      );
    case 'Flower':
      return (
        <G transform="translate(132 62)">
          {[0, 72, 144, 216, 288].map((r) => (
            <Ellipse key={r} cx={0} cy={-8} rx={5.5} ry={8} fill="#FF6F61" transform={`rotate(${r})`} />
          ))}
          <Circle r={5} fill="#FFC93F" />
        </G>
      );
    case 'Headband':
      return <Path d="M64 76c18-22 54-22 72 0" stroke="#FF6F61" strokeWidth={7} strokeLinecap="round" fill="none" />;
    case 'Bow tie':
      return (
        <G>
          <Path d="M100 162 84 152v20zM100 162l16-10v20z" fill="#FF6F61" />
          <Circle cx={100} cy={162} r={4.5} fill="#E2513F" />
        </G>
      );
    case 'Star earrings':
      return (
        <G fill="#FFC93F">
          <Path d="m60 116 2.5 5 5.5.5-4 3.8 1 5.4-5-2.7-5 2.7 1-5.4-4-3.8 5.5-.5z" />
          <Path d="m140 116 2.5 5 5.5.5-4 3.8 1 5.4-5-2.7-5 2.7 1-5.4-4-3.8 5.5-.5z" />
        </G>
      );
    default:
      return null;
  }
}

function Outfit({ outfit, color }: { outfit: number; color: (typeof OUTFIT_COLORS)[number] }) {
  const torso = 'M48 240c0-46 20-72 52-72s52 26 52 72z';
  return (
    <G>
      <Path d={torso} fill={color.base} />
      <Path d="M124 176c18 12 28 34 28 64h-22c0-30-2-50-6-64z" fill={color.shade} />
      {outfit === 0 && <Path d="m100 196 5 10 11 1.5-8 7.5 2 11-10-5.5-10 5.5 2-11-8-7.5 11-1.5z" fill="#FFFFFF" opacity={0.9} />}
      {outfit === 1 && (
        <G>
          <Rect x={76} y={196} width={48} height={44} rx={8} fill="#3D57C8" />
          <Path d="M80 200 72 172M120 200l8-28" stroke="#3D57C8" strokeWidth={7} strokeLinecap="round" />
          <Circle cx={84} cy={204} r={3.4} fill="#FFC93F" />
          <Circle cx={116} cy={204} r={3.4} fill="#FFC93F" />
        </G>
      )}
      {outfit === 2 && (
        <G>
          <Path d="M100 170v70" stroke={color.shade} strokeWidth={3} />
          <Path d="M84 170l16 18 16-18" fill="#FFFFFF" />
          {[198, 214, 230].map((y) => (
            <Circle key={y} cx={106} cy={y} r={2.6} fill={color.shade} />
          ))}
        </G>
      )}
      {outfit === 3 && (
        <G>
          <Path d="M66 180c8-10 20-14 34-14s26 4 34 14c-10 8-22 10-34 10s-24-2-34-10z" fill={color.shade} />
          <Path d="M92 188v16M108 188v16" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
          <Rect x={80} y={214} width={40} height={18} rx={8} fill={color.shade} />
        </G>
      )}
    </G>
  );
}

function Arms({ pose, skin, color }: { pose: Pose; skin: (typeof SKIN_TONES)[number]; color: (typeof OUTFIT_COLORS)[number] }) {
  const sleeve = (d: string, key: string) => <Path key={key} d={d} stroke={color.base} strokeWidth={20} strokeLinecap="round" fill="none" />;
  const hand = (x: number, y: number, key: string) => <Circle key={key} cx={x} cy={y} r={10} fill={skin.base} />;
  switch (pose) {
    case 'point':
      return <G>{[sleeve('M140 186q26-8 42-34', 'r'), hand(184, 148, 'rh'), sleeve('M60 186q-10 20-8 40', 'l')]}</G>;
    case 'celebrate':
      return <G>{[sleeve('M142 184q22-26 26-60', 'r'), hand(168, 120, 'rh'), sleeve('M58 184q-22-26-26-60', 'l'), hand(32, 120, 'lh')]}</G>;
    case 'think':
      return <G>{[sleeve('M136 190q-6 -20 -22 -38', 'r'), hand(114, 134, 'rh'), sleeve('M60 186q-10 20-8 40', 'l')]}</G>;
    case 'encourage':
      return (
        <G>
          {sleeve('M142 186q20-6 26-32', 'r')}
          {hand(168, 150, 'rh')}
          <Rect x={164} y={130} width={8} height={16} rx={4} fill={skin.base} />
          {sleeve('M60 186q-10 20-8 40', 'l')}
        </G>
      );
    case 'oops':
      return <G>{[sleeve('M142 186q20 0 34-16', 'r'), hand(178, 166, 'rh'), sleeve('M58 186q-20 0-34-16', 'l'), hand(22, 166, 'lh')]}</G>;
    default:
      return <G>{[sleeve('M140 186q10 20 8 40', 'r'), sleeve('M60 186q-10 20-8 40', 'l')]}</G>;
  }
}

export interface TeacherProps {
  identity: Pick<TeacherIdentity, 'skin' | 'hairStyle' | 'hairColor' | 'outfit' | 'outfitColor' | 'accessory'>;
  pose?: Pose;
  speaking?: boolean;
  size?: number;
  reduceMotion?: boolean;
}

function restingMouth(pose: Pose): MouthShape {
  return pose === 'celebrate' ? 'grin' : pose === 'think' || pose === 'listen' ? 'small' : pose === 'oops' ? 'o' : 'smile';
}

export function Teacher({ identity, pose = 'idle', speaking = false, size = 220, reduceMotion = false }: TeacherProps) {
  const skin = SKIN_TONES[identity.skin % SKIN_TONES.length]!;
  const hair = HAIR_COLORS[identity.hairColor % HAIR_COLORS.length]!;
  const outfitColor = OUTFIT_COLORS[identity.outfitColor % OUTFIT_COLORS.length]!;

  const [blink, setBlink] = useState(false);
  const [mouthFrame, setMouthFrame] = useState<MouthShape>('smile');

  // Blinking: random intervals, double blink sometimes.
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        setTimeout(() => alive && setBlink(false), 130);
        if (Math.random() < 0.2) {
          setTimeout(() => alive && setBlink(true), 260);
          setTimeout(() => alive && setBlink(false), 380);
        }
        schedule();
      }, 2500 + Math.random() * 3000);
    };
    schedule();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  // Lip flap while speaking.
  useEffect(() => {
    if (!speaking) return;
    const frames: MouthShape[] = ['open', 'small', 'wide', 'o', 'small', 'open', 'flat'];
    let i = 0;
    const id = setInterval(() => {
      i = (i + 1 + Math.floor(Math.random() * 2)) % frames.length;
      setMouthFrame(frames[i]!);
    }, 115);
    return () => clearInterval(id);
  }, [speaking, pose]);

  // Body motion.
  const breathe = useSharedValue(0);
  const lift = useSharedValue(0);
  const tilt = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    breathe.value = withRepeat(withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(breathe);
  }, [breathe, reduceMotion]);
  useEffect(() => {
    if (reduceMotion) {
      lift.value = 0;
      tilt.value = 0;
      return;
    }
    if (pose === 'celebrate') {
      lift.value = withSequence(withSpring(-22, { damping: 6, stiffness: 220 }), withSpring(0, { damping: 9 }));
    } else if (pose === 'oops') {
      lift.value = withSequence(withTiming(4, { duration: 120 }), withSpring(0));
    }
    tilt.value = withSpring(pose === 'think' ? -5 : pose === 'listen' ? 4 : pose === 'point' ? 3 : 0, { damping: 12 });
  }, [pose, lift, tilt, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: lift.value + breathe.value * -2 },
      { rotate: `${tilt.value}deg` },
      { scaleY: 1 + breathe.value * 0.012 },
    ],
  }));

  const gaze = pose === 'point' ? { x: 3, y: 1 } : pose === 'think' ? { x: -2, y: -3 } : { x: 0, y: 0 };
  const browLift = pose === 'think' || pose === 'oops' ? -4 : pose === 'celebrate' ? -3 : 0;
  const w = size;
  const h = (size * 240) / 200;

  return (
    <Animated.View style={[{ width: w, height: h }, style]} accessibilityRole="image" accessibilityLabel="Leon, your AI teacher">
      <Svg width={w} height={h} viewBox="0 0 200 240">
        <HairBack style={identity.hairStyle} color={hair} />
        <Outfit outfit={identity.outfit} color={outfitColor} />
        <Arms pose={pose} skin={skin} color={outfitColor} />
        <Rect x={90} y={140} width={20} height={26} rx={8} fill={skin.shade} />
        <Ellipse cx={62} cy={100} rx={8} ry={11} fill={skin.shade} />
        <Ellipse cx={138} cy={100} rx={8} ry={11} fill={skin.shade} />
        <Ellipse cx={100} cy={96} rx={38} ry={46} fill={skin.base} />
        <Path d="M128 66c10 14 12 36 4 54-6 14-18 22-32 22 20-10 30-40 28-76z" fill={skin.shade} opacity={0.5} />
        <Ellipse cx={78} cy={112} rx={8} ry={5} fill="#FF8C8C" opacity={0.35} />
        <Ellipse cx={122} cy={112} rx={8} ry={5} fill="#FF8C8C" opacity={0.35} />
        {/* eyes */}
        {blink ? (
          <G>
            <Path d="M77 97q7 4 14 0" stroke={ink} strokeWidth={3.4} strokeLinecap="round" fill="none" />
            <Path d="M109 97q7 4 14 0" stroke={ink} strokeWidth={3.4} strokeLinecap="round" fill="none" />
          </G>
        ) : (
          <G>
            <Ellipse cx={84} cy={96} rx={7} ry={8.5} fill="#FFFFFF" />
            <Ellipse cx={116} cy={96} rx={7} ry={8.5} fill="#FFFFFF" />
            <Circle cx={84 + gaze.x} cy={97 + gaze.y} r={4.6} fill={ink} />
            <Circle cx={116 + gaze.x} cy={97 + gaze.y} r={4.6} fill={ink} />
            <Circle cx={85.6 + gaze.x} cy={95 + gaze.y} r={1.5} fill="#FFFFFF" />
            <Circle cx={117.6 + gaze.x} cy={95 + gaze.y} r={1.5} fill="#FFFFFF" />
          </G>
        )}
        <Path d={`M76 ${82 + browLift}q8 -5 16 -1`} stroke={hair.base} strokeWidth={4} strokeLinecap="round" fill="none" />
        <Path d={`M108 ${81 + (pose === 'think' ? browLift - 2 : browLift)}q8 -4 16 1`} stroke={hair.base} strokeWidth={4} strokeLinecap="round" fill="none" />
        <Path d="M98 104q2 4 5 2" stroke={skin.shade} strokeWidth={3} strokeLinecap="round" fill="none" />
        <Mouth shape={speaking ? mouthFrame : restingMouth(pose)} />
        <HairFront style={identity.hairStyle} color={hair} />
        <Accessory id={identity.accessory} />
        {pose === 'think' && (
          <G>
            <Circle cx={160} cy={52} r={5} fill="#FFFFFF" />
            <Circle cx={172} cy={36} r={8} fill="#FFFFFF" />
          </G>
        )}
      </Svg>
    </Animated.View>
  );
}
