# Art bible — the living world (v0.12)

Extends `docs/ART_DIRECTION.md` (mood, shapes, originality) and `docs/DESIGN_SYSTEM.md` (tokens) to the world. Everything is original vector art drawn in code. No stock packs, nothing traced, no licensed characters.

## Look in one sentence
A small, warm picture-book diorama: isometric tiles you could hold in your hand, soft rounded objects, morning light.

## Rules
- **Perspective:**
  - Isometric 2:1 diamonds on a 4×3 board.
  - Drawing order runs back to front, by `column + row`.
  - The board is one raised slab, with a lighter top and darker sides.
- **Light:**
  - Light comes from the top left.
  - Each object gets one shade tone on its right or lower side.
  - Each object gets one flat ellipse shadow (`P.shadow`, ink at 16 %) on the ground.
- **Outline:** ink `#1F2A56` at 35 % opacity, 2 units wide, round joins. Never pure black.
- **Sprite box:**
  - Each sprite fits a 100×100 viewBox, with the ground line at y = 92.
  - The object is centred.
  - It must be recognisable at 48 pt.
- **Palette** (`P` in `src/ui/world/sprites.tsx`):
  - leaf `#5BB06C` / `#8ED08A` / `#3F8F55`
  - bark `#A0683B` / `#7A4A26`
  - wood `#D9A066` / `#B37A43`
  - apple `#FF6F61` / `#E2513F`
  - sun `#FFB938` / `#F29A12`
  - petal `#FF8FB1` / `#E5698F`
  - sky `#8FCBF2`
  - water `#5BA9E0`
  - paper `#FFFFFF`
  - No new hex values in screens.
- **Zone grounds:**
  - garden: grass;
  - workshop: warm planks;
  - library: lilac carpet under an arch with lamps;
  - harbour: sand and water.
- **Growth reads at a glance:** seed → sprout → small plant → full plant with fruit. Fruit disappears for the day after a harvest.
- **Friends** (Pip, Nora, Tiko, Mira) share the proportions of a big head, a small body and two-dot eyes. Each has one clear silhouette cue: spikes, a long beak, an antenna, a big nose. None resembles an existing character.
- **Text in the world** appears only on signs and book covers, in the display font, at 14 units or more.

## Territories (v0.12)
Each territory keeps the same slab and light; only the ground tint, the backdrop and a few signature props change, so the world reads as one place:
- **House:** warm wood floor, a window; the child's drawings hang in frames (their own strokes, scaled), trophies from finished chapters.
- **Village of Sounds:** cobbles, a striped stall awning; the frog grocer Bao.
- **Forest of Numbers:** moss ground, pines; pinecones, berries and logs made to be counted (never more than 10 in a pile); the owl ranger Oki.
- **Stage:** boards and a curtain; drum, hat, puppet.
- **Beach:** sand and a strip of sea; sandcastles and sand drawings by shape; the crab lifeguard Kai.
All new friends are original animals in the house palette; none is modelled on an existing character.

## 3D world (v0.13)
- **Look:** low-poly, flat-shaded, vertex colours, no textures. Soft hemisphere light + one sun with shadows; gentle fog; sky colour follows the 20-minute day.
- **Shapes:** every model is primitives (boxes, cylinders, cones, spheres) composed in code; chunky proportions readable from a high camera; roofs in Sunlit reds and blues.
- **Characters:** five original villagers (Pip hedgehog, Juno badger, Mira mole, Bao frog, Tiko robot) — round bodies, one species hint each (spines, stripe, snout, wide mouth, antenna). No resemblance to any existing franchise character.
- **Feedback:** builds pop in (scale ease-out, never from 0); ghosts of a project are gold and breathe; requests are gold bubbles above the landmark.
- **Palette:** `src/ui/world3d/palette.ts`, derived from the Sunlit Storybook tokens; biome colours are muted so the child's buildings stand out.

## Motion and sound
- **New things.** Something new rises 10 px into place (`Rise`). A tap squishes (scale 0.97).
- **Reduce motion.** With reduce motion on, nothing moves.
- **What we never do:** no confetti, no shaking for mistakes, no flashing.
- **Sound.** Leon's voice speaks each line when sound is on. Haptics: `select` on picks.

## Production pipeline (decision D-073)
- **Now:** hand-written SVG components (react-native-svg). Their strengths:
  - zero cost and zero network;
  - they work in Expo Go and on the web;
  - they are diffable and testable.
- **Next, for a character animation:** Rive (runtime MIT, editor plans in `docs/COSTS_AND_TOOLS.md` §3.3).
  - It needs a development build, which would revise D-004 (Expo Go).
  - We only take this on when an animator joins.
- **Generated art.** Higgsfield and Scenario were evaluated on paper only. Their pages could not be read from the build environment, so their prices and their commercial rights to outputs are unverified, and **nothing generated is used**.
  - Any future use needs written rights to outputs, a human redraw into this style, and no likeness to existing characters.
- **Free tools.** Blender, Inkscape and Krita are free (GPL). They are good for reference poses and for an illustrator's drafts that are then vectorised by hand.
