# Design system — "Sunlit Storybook"

Source of truth: `src/ui/theme.ts`. Components: `src/ui/components.tsx`.

## Colour
| Token | Hex | Use |
|---|---|---|
| sky / skyHigh / skyDeep | #CDEBFF / #E9F6FF / #8FCBF2 | Dominant background, the board |
| meadow / meadowDeep / meadowShade | #8ED08A / #5BB06C / #3F8F55 | Ground, success shapes |
| marigold / marigoldDeep | #FFB938 / #F29A12 | Primary action, current progress |
| coral / coralDeep | #FF6F61 / #E2513F | Attention, **vowels** |
| consonant | #2F4BB8 | Consonant letters, focus ring |
| ink / inkSoft | #1F2A56 / #56608A | Text (never pure black) |
| night | #16204A | Evening home scene |

Vowel/consonant colour coding is constant everywhere letters appear, and it is reinforced by a dot under each tile. That way it never depends on colour alone.

## Type
- Display: Fredoka 600/700 (titles, buttons).
- Body and reading: Lexend 400/500/600. Lexend was chosen for its wide letterforms; reading text uses single-storey-like clarity at ≥ 19 pt.
- Letter tiles: ≥ 64 pt.

## Space, radius, touch
- Space scale 4/8/12/16/24/32/48. Radius 12/18/28/pill.
- Minimum touch target **56 pt** (`TOUCH`), above Apple's 44 pt, for small hands.
- Answer cards ≥ 96 pt square, at most 3–4 per row.

## Components
`Screen`, `Squish` (pressable: scale 0.97 in 120 ms ease-out, haptic on press-in, `haptic='select'` for picks), `Button` (primary/quiet), `ChoiceCard` (idle/hint/correct states), `Bubble` (speech bubble; `compact` variant for long recall), `Badge` (info/warn/ok), `Wordmark`, `Card`, `Meter`, `NavBar`, `ParentGate`. Motion: `Rise`, `SparkleBurst` (`src/ui/motion.tsx`). Onboarding: `ProgressBar`, `Dots`, `LangToggle`, `LetterTiles`, `SafeShield`, `Cupcake`, `Flag`, `BookArt`, `BlocksArt`, `SmallIcon` (`src/ui/onboarding.tsx`).

## Rules
- One primary action per screen.
- No red "wrong" states for children: a miss shows the teacher's "oops" pose and a new explanation, not a red cross.
- No score counters, coins or streak flames on child screens.
- The demo badge stays visible in demo mode.
