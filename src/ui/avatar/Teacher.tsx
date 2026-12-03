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
import { ACCESSORIES, HAIR_COLORS, HATS, OUTFIT_COLORS, SKIN_TONES, type Pose } from './parts';

/**
 * LEON — the teacher. Chibi proportions (big round head, short full body),
 * drawn entirely in SVG for LEON. Layers, back to front:
 * shadow · cape · hair back · legs/shoes · torso/outfit · arms · ears · head ·
 * face · hair front · accessory · hat.
 *
 * Life: breathing, randomised blinking, lip-flap synced to speech, a hop on
 * celebrate, a two-frame wave, head tilt per pose. `still` freezes everything
 * (used for the small option thumbnails in the studio).
 *
 * Geometry (viewBox 0 0 200 240): head ellipse centre (100,94) r 50×47;
 * eyes (80,98)/(120,98); mouth centre (100,120); shoulders (70,150)/(130,150).
 */

const ink = '#1F2A56';
const mouthDark = '#7A2E3A';
const tongue = '#F07F8C';
const pantsColor = '#2E3A6B';

type MouthShape = 'smile' | 'small' | 'open' | 'wide' | 'o' | 'flat' | 'grin';
type Skin = (typeof SKIN_TONES)[number];
type Hair = (typeof HAIR_COLORS)[number];
type Cloth = (typeof OUTFIT_COLORS)[number];

function Mouth({ shape }: { shape: MouthShape }) {
  switch (shape) {
    case 'smile':
      return <Path d="M88 118q12 11 24 0" stroke={ink} strokeWidth={3.6} strokeLinecap="round" fill="none" />;
    case 'grin':
      return (
        <G>
          <Path d="M84 114q16 22 32 0z" fill={mouthDark} />
          <Path d="M88 115h24l-2.5 4.5h-19z" fill="#FFFFFF" />
          <Ellipse cx={100} cy={126} rx={6} ry={2.6} fill={tongue} />
        </G>
      );
    case 'small':
      return <Ellipse cx={100} cy={120} rx={5.5} ry={4} fill={mouthDark} />;
    case 'open':
      return (
        <G>
          <Ellipse cx={100} cy={120} rx={9} ry={8} fill={mouthDark} />
          <Ellipse cx={100} cy={124.5} rx={5} ry={2.6} fill={tongue} />
        </G>
      );
    case 'wide':
      return (
        <G>
          <Path d="M86 115q14 17 28 0z" fill={mouthDark} />
          <Ellipse cx={100} cy={122} rx={6} ry={2.4} fill={tongue} />
        </G>
      );
    case 'o':
      return <Ellipse cx={100} cy={120} rx={5} ry={6.5} fill={mouthDark} />;
    case 'flat':
      return <Path d="M92 120h16" stroke={ink} strokeWidth={3.6} strokeLinecap="round" />;
  }
}

/* ---------------------------------- hair --------------------------------- */

function HairBack({ style, color }: { style: number; color: Hair }) {
  switch (style) {
    case 0:
      return (
        <G fill={color.base}>
          {[[54, 76], [60, 54], [76, 38], [98, 32], [120, 36], [138, 50], [148, 70], [50, 100], [152, 100], [56, 122], [146, 122]].map(([x, y], i) => (
            <Circle key={i} cx={x} cy={y} r={19} />
          ))}
        </G>
      );
    case 2:
      return (
        <G>
          <Circle cx={100} cy={30} r={20} fill={color.base} />
          <Path d="M90 22q10-6 20 0" stroke={color.shine} strokeWidth={3.5} strokeLinecap="round" fill="none" />
        </G>
      );
    case 3:
      return <Path d="M44 100C38 162 50 188 66 194h68c16-6 28-32 22-94-4-62-108-62-112 0z" fill={color.base} />;
    case 4:
      return (
        <G fill={color.base}>
          <Circle cx={46} cy={62} r={23} />
          <Circle cx={154} cy={62} r={23} />
        </G>
      );
    case 6:
      return (
        <G>
          <Path d="M140 64c34-6 50 34 34 78-2-30-14-52-36-58z" fill={color.base} />
          <Path d="M150 74c12 6 18 20 18 34" stroke={color.shine} strokeWidth={3.5} strokeLinecap="round" fill="none" />
        </G>
      );
    default:
      return null;
  }
}

function HairFront({ style, color }: { style: number; color: Hair }) {
  // Every style shares a cap over the crown (top ≈ y 44), so none looks bald.
  const cap = (fringe: string, opacity = 1) => <Path d={`M48 104C42 26 158 26 152 104${fringe}z`} fill={color.base} opacity={opacity} />;
  const shine = (d: string) => <Path d={d} stroke={color.shine} strokeWidth={4} strokeLinecap="round" fill="none" />;
  switch (style) {
    case 0:
      return <G>{cap('C150 86 140 74 126 76C118 66 106 66 98 72C88 64 74 68 68 78C58 80 50 90 48 104')}{shine('M72 50c10-7 22-9 34-7')}</G>;
    case 1:
      return <G>{cap('C148 84 136 70 118 70C104 62 82 64 70 72C58 78 50 90 48 104')}{shine('M78 48c12-5 26-5 36 0')}</G>;
    case 2:
    case 4:
      return <G>{cap('C146 82 128 68 100 68C72 68 54 82 48 104')}{shine('M84 46c10-4 22-4 32 1')}</G>;
    case 3:
      return <G>{cap('C150 88 136 66 112 62C106 78 82 90 48 104')}{shine('M116 48c10 4 18 12 22 22')}</G>;
    case 5:
      return cap('C142 76 58 76 48 104', 0.55);
    case 6:
      return (
        <G>
          {cap('C148 84 134 70 116 70C100 64 80 66 68 74C58 80 50 90 48 104')}
          <Rect x={138} y={58} width={10} height={14} rx={4} fill="#FF6F61" transform="rotate(-20 143 65)" />
          {shine('M80 48c12-5 26-5 36 0')}
        </G>
      );
    case 7:
      return (
        <G>
          <Path d="M52 74 58 30l16 22 10-34 16 26 14-30 10 32 18-22 4 44z" fill={color.base} />
          {cap('C148 84 134 72 118 72C104 64 84 66 70 74C58 80 50 90 48 104')}
        </G>
      );
    default:
      return null;
  }
}

/* ---------------------------------- body --------------------------------- */

const TORSO = 'M66 156C66 142 82 136 100 136S134 142 134 156L138 200c0 8-6 12-14 12H76c-8 0-14-4-14-12z';

function Legs({ outfit, cloth }: { outfit: number; cloth: Cloth }) {
  const pants = outfit === 1 ? '#3D57C8' : pantsColor;
  return (
    <G>
      <Rect x={78} y={200} width={18} height={26} rx={8} fill={pants} />
      <Rect x={104} y={200} width={18} height={26} rx={8} fill={pants} />
      <Ellipse cx={85} cy={229} rx={14} ry={7.5} fill={cloth.shade} />
      <Ellipse cx={115} cy={229} rx={14} ry={7.5} fill={cloth.shade} />
      <Ellipse cx={83} cy={226.5} rx={7} ry={2.5} fill="#FFFFFF" opacity={0.45} />
      <Ellipse cx={113} cy={226.5} rx={7} ry={2.5} fill="#FFFFFF" opacity={0.45} />
    </G>
  );
}

function Cape({ cloth }: { cloth: Cloth }) {
  return <Path d="M70 148 44 222q56 16 112 0l-26-74z" fill={cloth.shade} />;
}

function Outfit({ outfit, cloth }: { outfit: number; cloth: Cloth }) {
  const base = outfit === 5 ? '#FFFFFF' : cloth.base;
  return (
    <G>
      <Path d={TORSO} fill={base} />
      <Path d="M122 140c8 4 12 10 12 16l4 44c0 8-6 12-14 12h-6c6-18 8-46 4-72z" fill={outfit === 5 ? '#E4E9F5' : cloth.shade} opacity={0.55} />
      {outfit === 0 && <Path d="m100 160 5.5 11 12 1.7-8.7 8.4 2 12-10.8-5.7-10.8 5.7 2-12-8.7-8.4 12-1.7z" fill="#FFFFFF" opacity={0.95} />}
      {outfit === 1 && (
        <G>
          <Rect x={76} y={162} width={48} height={50} rx={9} fill="#3D57C8" />
          <Path d="M80 166 74 142M120 166l6-24" stroke="#3D57C8" strokeWidth={7} strokeLinecap="round" />
          <Circle cx={83} cy={170} r={3.4} fill="#FFC93F" />
          <Circle cx={117} cy={170} r={3.4} fill="#FFC93F" />
          <Rect x={90} y={180} width={20} height={14} rx={4} fill="#2F47A8" />
        </G>
      )}
      {outfit === 2 && (
        <G>
          <Path d="M100 140v72" stroke={cloth.shade} strokeWidth={3} />
          <Path d="M86 140l14 18 14-18z" fill="#FFFFFF" />
          {[170, 186, 202].map((y) => (
            <Circle key={y} cx={106} cy={y} r={2.8} fill={cloth.shade} />
          ))}
        </G>
      )}
      {outfit === 3 && (
        <G>
          <Path d="M68 148c8-10 18-14 32-14s24 4 32 14c-8 8-20 10-32 10s-24-2-32-10z" fill={cloth.shade} />
          <Path d="M92 154v16M108 154v16" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
          <Rect x={80} y={184} width={40} height={18} rx={8} fill={cloth.shade} />
        </G>
      )}
      {outfit === 4 && (
        <G fill="#FFFFFF" opacity={0.85}>
          {[158, 176, 194].map((y) => (
            <Rect key={y} x={65} y={y} width={71} height={8} rx={4} />
          ))}
        </G>
      )}
      {outfit === 5 && (
        <G>
          <Circle cx={100} cy={176} r={15} fill={cloth.base} />
          <Path d="m100 166 3.6 7.3 8 1.2-5.8 5.6 1.4 8-7.2-3.8-7.2 3.8 1.4-8-5.8-5.6 8-1.2z" fill="#FFC93F" />
          <Rect x={64} y={198} width={72} height={8} rx={4} fill={cloth.base} />
        </G>
      )}
    </G>
  );
}

function Arms({ pose, skin, cloth, outfit, waveUp }: { pose: Pose; skin: Skin; cloth: Cloth; outfit: number; waveUp: boolean }) {
  const sleeveColor = outfit === 5 ? '#FFFFFF' : cloth.base;
  const sleeve = (d: string) => <Path d={d} stroke={sleeveColor} strokeWidth={17} strokeLinecap="round" fill="none" />;
  const hand = (x: number, y: number) => <Circle cx={x} cy={y} r={9.5} fill={skin.base} />;
  const restL = <G>{sleeve('M72 150q-12 18-11 40')}{hand(61, 194)}</G>;
  const restR = <G>{sleeve('M128 150q12 18 11 40')}{hand(139, 194)}</G>;
  switch (pose) {
    case 'point':
      return <G>{restL}{sleeve('M128 150q24-4 38-28')}{hand(168, 120)}</G>;
    case 'celebrate':
      return <G>{sleeve('M72 150q-22-16-26-44')}{hand(45, 102)}{sleeve('M128 150q22-16 26-44')}{hand(155, 102)}</G>;
    case 'think':
      return <G>{restL}{sleeve('M128 152q14-2 4-14')}{hand(122, 136)}</G>;
    case 'encourage':
      return (
        <G>
          {restL}
          {sleeve('M128 150q22 2 30-20')}
          {hand(160, 126)}
          <Rect x={155} y={106} width={9} height={17} rx={4.5} fill={skin.base} />
        </G>
      );
    case 'oops':
      return <G>{sleeve('M72 152q-20 6-28-10')}{hand(42, 140)}{sleeve('M128 152q20 6 28-10')}{hand(158, 140)}</G>;
    case 'wave':
      return waveUp ? (
        <G>{restL}{sleeve('M128 150q24-10 30-40')}{hand(160, 106)}</G>
      ) : (
        <G>{restL}{sleeve('M128 150q28-4 40-30')}{hand(170, 116)}</G>
      );
    case 'listen':
      return <G>{restL}{sleeve('M128 150q24-6 26-34')}{hand(152, 114)}</G>;
    default:
      return <G>{restL}{restR}</G>;
  }
}

/* --------------------------------- extras -------------------------------- */

function Accessory({ id }: { id: number }) {
  switch (ACCESSORIES[id]) {
    case 'Round glasses':
      return (
        <G stroke={ink} strokeWidth={3} fill="#FFFFFF" fillOpacity={0.18}>
          <Circle cx={80} cy={98} r={14} />
          <Circle cx={120} cy={98} r={14} />
          <Path d="M94 97h12" fill="none" />
        </G>
      );
    case 'Heart glasses':
      return (
        <G fill="#FF6F61" fillOpacity={0.35} stroke="#E2513F" strokeWidth={3} strokeLinejoin="round">
          <Path d="M80 112 66 98c-6-7 0-17 8-14 3 1 5 3 6 5 1-2 3-4 6-5 8-3 14 7 8 14z" />
          <Path d="M120 112l-14-14c-6-7 0-17 8-14 3 1 5 3 6 5 1-2 3-4 6-5 8-3 14 7 8 14z" />
          <Path d="M94 94h12" fill="none" />
        </G>
      );
    case 'Flower':
      return (
        <G transform="translate(136 64)">
          {[0, 72, 144, 216, 288].map((r) => (
            <Ellipse key={r} cx={0} cy={-8} rx={5.5} ry={8} fill="#FF6F61" transform={`rotate(${r})`} />
          ))}
          <Circle r={5} fill="#FFC93F" />
        </G>
      );
    case 'Headband':
      return <Path d="M54 80c22-28 70-28 92 0" stroke="#FF6F61" strokeWidth={8} strokeLinecap="round" fill="none" />;
    case 'Bow tie':
      return (
        <G>
          <Path d="M100 146 84 136v20zM100 146l16-10v20z" fill="#FF6F61" />
          <Circle cx={100} cy={146} r={4.5} fill="#E2513F" />
        </G>
      );
    case 'Star earrings':
      return (
        <G fill="#FFC93F">
          <Path d="m50 116 2.5 5 5.5.5-4 3.8 1 5.4-5-2.7-5 2.7 1-5.4-4-3.8 5.5-.5z" />
          <Path d="m150 116 2.5 5 5.5.5-4 3.8 1 5.4-5-2.7-5 2.7 1-5.4-4-3.8 5.5-.5z" />
        </G>
      );
    case 'Freckles':
      return (
        <G fill="#B9733F" opacity={0.6}>
          {[[68, 110], [74, 114], [66, 116], [132, 110], [126, 114], [134, 116]].map(([x, y], i) => (
            <Circle key={i} cx={x} cy={y} r={1.6} />
          ))}
        </G>
      );
    default:
      return null;
  }
}

function Hat({ id }: { id: number }) {
  switch (HATS[id]) {
    case 'Cap':
      return (
        <G>
          <Path d="M50 80C50 26 150 26 150 80z" fill="#FF6F61" />
          <Path d="M118 76q40-8 56 6-24 8-58 4z" fill="#E2513F" />
          <Path d="M100 32v46" stroke="#E2513F" strokeWidth={3} />
          <Circle cx={100} cy={32} r={5} fill="#E2513F" />
        </G>
      );
    case 'Crown':
      return (
        <G>
          <Path d="M62 58 68 20l18 20 14-28 14 28 18-20 6 38z" fill="#FFC93F" stroke="#F29A12" strokeWidth={3} strokeLinejoin="round" />
          <Circle cx={100} cy={44} r={5} fill="#FF6F61" />
          <Circle cx={78} cy={48} r={3.5} fill="#3D57C8" />
          <Circle cx={122} cy={48} r={3.5} fill="#3FB28F" />
        </G>
      );
    case 'Beanie':
      return (
        <G>
          <Path d="M50 82C50 22 150 22 150 82z" fill="#3D57C8" />
          <Rect x={46} y={70} width={108} height={18} rx={9} fill="#2F47A8" />
          {[60, 76, 92, 108, 124, 140].map((x) => (
            <Path key={x} d={`M${x} 72v14`} stroke="#5E78E3" strokeWidth={3} strokeLinecap="round" />
          ))}
          <Circle cx={100} cy={22} r={11} fill="#FFFFFF" />
        </G>
      );
    case 'Wizard hat':
      return (
        <G>
          <Path d="M58 66Q100 52 142 66L108 2z" fill="#8A63D2" />
          <Ellipse cx={100} cy={66} rx={60} ry={10} fill="#6E4BB8" />
          <Path d="m104 26 2.5 5 5.5.8-4 3.9.9 5.4-4.9-2.6-4.9 2.6.9-5.4-4-3.9 5.5-.8z" fill="#FFC93F" />
          <Circle cx={88} cy={48} r={2.5} fill="#FFC93F" />
          <Circle cx={120} cy={52} r={2} fill="#FFC93F" />
        </G>
      );
    case 'Headphones':
      return (
        <G>
          <Path d="M46 100C40 22 160 22 154 100" stroke="#1F2A56" strokeWidth={8} strokeLinecap="round" fill="none" />
          <Rect x={34} y={86} width={18} height={32} rx={9} fill="#FF6F61" />
          <Rect x={148} y={86} width={18} height={32} rx={9} fill="#FF6F61" />
        </G>
      );
    case 'Flower crown':
      return (
        <G>
          <Path d="M54 70c24-22 68-22 92 0" stroke="#3FB28F" strokeWidth={4} fill="none" strokeLinecap="round" />
          {[[58, 66, '#FF6F61'], [76, 54, '#FFC93F'], [100, 49, '#F27BB0'], [124, 54, '#FFC93F'], [142, 66, '#FF6F61']].map(([x, y, c], i) => (
            <G key={i}>
              <Circle cx={x as number} cy={y as number} r={8} fill={c as string} />
              <Circle cx={x as number} cy={y as number} r={3} fill="#FFFFFF" />
            </G>
          ))}
        </G>
      );
    case 'Explorer hat':
      return (
        <G>
          <Ellipse cx={100} cy={70} rx={68} ry={13} fill="#C9A26A" />
          <Path d="M58 70C58 28 142 28 142 70z" fill="#DDBB82" />
          <Rect x={58} y={58} width={84} height={10} rx={4} fill="#8B6A3E" />
        </G>
      );
    default:
      return null;
  }
}

function Eyes({ style, blink, gaze }: { style: number; blink: boolean; gaze: { x: number; y: number } }) {
  if (blink) {
    return (
      <G>
        <Path d="M71 99q9 5 18 0" stroke={ink} strokeWidth={3.6} strokeLinecap="round" fill="none" />
        <Path d="M111 99q9 5 18 0" stroke={ink} strokeWidth={3.6} strokeLinecap="round" fill="none" />
      </G>
    );
  }
  const eye = (cx: number) => (
    <G key={cx}>
      <Ellipse cx={cx} cy={98} rx={9} ry={10.5} fill="#FFFFFF" />
      <Circle cx={cx + gaze.x} cy={99 + gaze.y} r={6} fill={ink} />
      <Circle cx={cx + 2.2 + gaze.x} cy={96.2 + gaze.y} r={style === 2 ? 2.6 : 2} fill="#FFFFFF" />
      {style === 2 && <Circle cx={cx - 2 + gaze.x} cy={102 + gaze.y} r={1.2} fill="#FFFFFF" />}
    </G>
  );
  return (
    <G>
      {eye(80)}
      {eye(120)}
      {style === 1 && (
        <G stroke={ink} strokeWidth={2.4} strokeLinecap="round">
          <Path d="M71 92l-4-3M74 89l-2-4" />
          <Path d="M129 92l4-3M126 89l2-4" />
        </G>
      )}
    </G>
  );
}

/* ---------------------------------- main --------------------------------- */

export type TeacherLook = Pick<TeacherIdentity, 'skin' | 'hairStyle' | 'hairColor' | 'outfit' | 'outfitColor' | 'accessory' | 'hat' | 'eyes'>;

export interface TeacherProps {
  identity: TeacherLook;
  pose?: Pose;
  speaking?: boolean;
  size?: number;
  reduceMotion?: boolean;
  /** Frozen render: no timers, no animation. For thumbnails. */
  still?: boolean;
  /** 'head' frames the head and shoulders (thumbnails for hair, eyes, hats). */
  crop?: 'full' | 'head';
}

function restingMouth(pose: Pose): MouthShape {
  return pose === 'celebrate' || pose === 'wave' ? 'grin' : pose === 'think' || pose === 'listen' ? 'small' : pose === 'oops' ? 'o' : 'smile';
}

export function Teacher({ identity, pose = 'idle', speaking = false, size = 220, reduceMotion = false, still = false, crop = 'full' }: TeacherProps) {
  const skin = SKIN_TONES[identity.skin % SKIN_TONES.length]!;
  const hair = HAIR_COLORS[identity.hairColor % HAIR_COLORS.length]!;
  const cloth = OUTFIT_COLORS[identity.outfitColor % OUTFIT_COLORS.length]!;
  const eyesStyle = identity.eyes ?? 0;

  const [blink, setBlink] = useState(false);
  const [mouthFrame, setMouthFrame] = useState<MouthShape>('smile');
  const [waveUp, setWaveUp] = useState(false);

  useEffect(() => {
    if (still) return;
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (fn: () => void, ms: number) => timers.push(setTimeout(() => alive && fn(), ms));
    const schedule = () =>
      later(() => {
        setBlink(true);
        later(() => setBlink(false), 130);
        if (Math.random() < 0.2) {
          later(() => setBlink(true), 260);
          later(() => setBlink(false), 380);
        }
        schedule();
      }, 2500 + Math.random() * 3000);
    schedule();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
  }, [still]);

  useEffect(() => {
    if (!speaking || still) return;
    const frames: MouthShape[] = ['open', 'small', 'wide', 'o', 'small', 'open', 'flat'];
    let i = 0;
    const id = setInterval(() => {
      i = (i + 1 + Math.floor(Math.random() * 2)) % frames.length;
      setMouthFrame(frames[i]!);
    }, 115);
    return () => clearInterval(id);
  }, [speaking, still]);

  useEffect(() => {
    if (pose !== 'wave' || still || reduceMotion) return;
    const id = setInterval(() => setWaveUp((w) => !w), 260);
    return () => clearInterval(id);
  }, [pose, still, reduceMotion]);

  const breathe = useSharedValue(0);
  const lift = useSharedValue(0);
  const tilt = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion || still) return;
    breathe.set(withRepeat(withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(breathe);
  }, [breathe, reduceMotion, still]);
  useEffect(() => {
    if (reduceMotion || still) {
      lift.set(0);
      tilt.set(0);
      return;
    }
    if (pose === 'celebrate') {
      lift.set(withSequence(withTiming(-24, { duration: 220, easing: Easing.bezier(0.23, 1, 0.32, 1) }), withSpring(0, { duration: 500, dampingRatio: 0.5 })));
    } else if (pose === 'oops') {
      lift.set(withSequence(withTiming(4, { duration: 120 }), withSpring(0, { duration: 400, dampingRatio: 0.7 })));
    }
    tilt.set(withSpring(pose === 'think' ? -5 : pose === 'listen' ? 5 : pose === 'point' ? 3 : pose === 'wave' ? -3 : 0, { duration: 400, dampingRatio: 0.8 }));
  }, [pose, lift, tilt, reduceMotion, still]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.get() + breathe.get() * -2 }, { rotate: `${tilt.get()}deg` }, { scaleY: 1 + breathe.get() * 0.012 }],
  }));

  const gaze = pose === 'point' ? { x: 3, y: 1 } : pose === 'think' ? { x: -2, y: -3 } : pose === 'listen' ? { x: 2, y: 0 } : { x: 0, y: 0 };
  const browLift = pose === 'think' || pose === 'oops' ? -4 : pose === 'celebrate' || pose === 'wave' ? -3 : 0;
  const w = size;
  const h = crop === 'head' ? (size * 150) / 150 : (size * 240) / 200;
  const viewBox = crop === 'head' ? '18 -12 164 164' : '0 0 200 240';

  return (
    <Animated.View style={[{ width: w, height: h }, style]} accessibilityRole="image" accessibilityLabel="Leon, your AI teacher">
      <Svg width={w} height={h} viewBox={viewBox}>
        <Ellipse cx={100} cy={234} rx={48} ry={5.5} fill="#1F2A56" opacity={0.12} />
        {identity.outfit === 5 && <Cape cloth={cloth} />}
        <HairBack style={identity.hairStyle} color={hair} />
        <Legs outfit={identity.outfit} cloth={cloth} />
        <Outfit outfit={identity.outfit} cloth={cloth} />
        <Arms pose={pose} skin={skin} cloth={cloth} outfit={identity.outfit} waveUp={waveUp} />
        <Ellipse cx={50} cy={102} rx={8.5} ry={11} fill={skin.shade} />
        <Ellipse cx={150} cy={102} rx={8.5} ry={11} fill={skin.shade} />
        <Ellipse cx={100} cy={94} rx={50} ry={47} fill={skin.base} />
        <Path d="M136 64c12 16 14 40 4 58-8 14-22 20-36 20 24-12 36-44 32-78z" fill={skin.shade} opacity={0.45} />
        <Ellipse cx={70} cy={114} rx={9} ry={5.5} fill="#FF8C8C" opacity={0.4} />
        <Ellipse cx={130} cy={114} rx={9} ry={5.5} fill="#FF8C8C" opacity={0.4} />
        <Eyes style={eyesStyle} blink={blink} gaze={gaze} />
        {eyesStyle === 3 && !blink && (
          <G fill={skin.base}>
            <Path d="M70 93q10-8 20 0v-8H70z" />
            <Path d="M110 93q10-8 20 0v-8h-20z" />
          </G>
        )}
        <Path d={`M70 ${81 + browLift}q10-6 20-1`} stroke={hair.base} strokeWidth={4.2} strokeLinecap="round" fill="none" />
        <Path d={`M110 ${80 + (pose === 'think' ? browLift - 2 : browLift)}q10-5 20 1`} stroke={hair.base} strokeWidth={4.2} strokeLinecap="round" fill="none" />
        <Path d="M97 107q3 4 6 1" stroke={skin.shade} strokeWidth={3} strokeLinecap="round" fill="none" />
        <Mouth shape={speaking && !still ? mouthFrame : restingMouth(pose)} />
        <HairFront style={identity.hairStyle} color={hair} />
        <Accessory id={identity.accessory} />
        <Hat id={identity.hat ?? 0} />
        {pose === 'think' && (
          <G>
            <Circle cx={166} cy={56} r={5} fill="#FFFFFF" />
            <Circle cx={178} cy={38} r={8} fill="#FFFFFF" />
          </G>
        )}
      </Svg>
    </Animated.View>
  );
}
