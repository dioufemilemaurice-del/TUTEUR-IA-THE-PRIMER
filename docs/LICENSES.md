# Dependencies and licences

Licences read on 2026-12-05 from each package's own `package.json` in `node_modules`. This is a register, not legal advice: the store submission needs a legal check (REVIEW_PACKETS).

## App (`package.json`)
| Package | Version | Licence |
|---|---|---|
| expo and expo-* modules (audio, constants, crypto, file-system, font, haptics, linking, notifications, print, router, secure-store, speech, splash-screen, status-bar, system-ui) | ~58 | MIT |
| expo-iap | ^6.7.2 | MIT |
| expo-speech-recognition | ^58.1.2 | MIT |
| react, react-dom | 19.3.0 | MIT |
| react-native | 0.88.1 | MIT |
| react-native-gesture-handler, -reanimated, -worklets, -safe-area-context, -screens, -svg, -web | see package.json | MIT |
| @react-native-async-storage/async-storage | 2.2.0 | MIT |
| @noble/ciphers, @noble/hashes | ^2.4.0 | MIT |
| fflate | ^0.8.3 | MIT |
| zod | ^4.6.7 | MIT |
| @expo-google-fonts/fredoka, @expo-google-fonts/lexend | ^0.4.1 | MIT (package) and SIL OFL 1.1 (fonts) |

Dev only (not shipped): @playwright/test (Apache-2.0), @axe-core/playwright (MPL-2.0), eslint (MIT), typescript (Apache-2.0), vitest (MIT).

## Gateway (`server/package.json`)
| Package | Licence |
|---|---|
| @anthropic-ai/sdk | Apache-2.0 |
| @apple/app-store-server-library | MIT |
| zod | MIT |

## Content
- **LEON's own content** (curriculum, explanations, generated decodable books, world, characters, illustrations, sprites): original, made for LEON.
- **Open books:**
  - African Storybook, Storybooks Canada / Global Storybooks and Book Dash: CC BY 3.0 / 4.0 as recorded per book. NC stories are excluded.
  - Attribution is shown in the reader and kept in `src/content/open-library`.
  - LEON adaptations are labelled as such (D-051).
- **Frequent words:** English Dolch lists (public domain). French, Spanish and Portuguese lists are LEON's own (D-062).
- **Not used:** UFLI materials, Dubois-Buyse, Manulex, StoryWeaver page text (needs an account), and any generated art (D-073).

## Added in v0.13 (3D world) — read with `npm view` on 2026-12-08
| Package | Version | Licence |
|---|---|---|
| three | 0.187.0 | MIT |
| @react-three/fiber | 9.8.2 | MIT |
| expo-gl | ~58.0.4 | MIT |
| simplex-noise | 4.0.3 | MIT |
| @types/three (dev) | see package.json | MIT |

3D models: none imported. All are built from code primitives (`src/ui/world3d/models.tsx`), original. Asset sources considered but not used (Kenney, Quaternius, Poly Haven — commonly published as CC0, licence pages not reachable from this session) are listed in `TECH_SELECTION.md`.
