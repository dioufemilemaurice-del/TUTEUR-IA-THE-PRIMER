# Game design document — LEON v0.12

## Pillars
1. **A living world.** It is the child's own. It changes because of them, and it waits for them without decaying.
2. **Knowledge → action.** What is learned becomes a power in the world (`docs/KNOWLEDGE_TO_ACTION.md`).
3. **Speak & Build.** The child's idea becomes a project (`docs/SPEAK_AND_BUILD.md`).
4. **A personal teacher.** Leon knows what the child has met, mastered and used, and says only true things about it (memory with provenance).

## Three modes, from Home
| Mode | Button | What happens |
|---|---|---|
| Adventure | « Continuer mon aventure » (after today's path) | `/adventure`: the current chapter (learn, help a friend, build, make, show, make a book), each step leading to the right place; the last step ends the chapter with a trophy and a book page, then the next chapter (D-081) |
| Free world | « Mon monde » | Free play: plant, water, harvest, craft, carry, write signs, shelve books, travel between zones |
| Speak & Build | « J'ai une idée ! » | Say an idea or tap a picture → a project with countable steps in the child's world |

The daily lesson path (Today with Leon) is unchanged and remains the main learning time. The world is where that learning is used.

## Core loops
- **Minute loop.** Tap a thing → see the actions it allows → do one → see the world change, with a kind line from Leon.
- **Session loop.** Gather → craft → place or give → help a friend → see a gift arrive.
- **Day loop.** The world grows a little each new day (one stage per plant), so there is something new to see when the child comes back. Nothing is lost while away.
- **Long loop.** Finished projects, signs written and books made fill the world. The book about my world reads that history back.

## Why free play is fun on its own
It combines mechanics, so there is no one-off content:
- grow + harvest + craft (jam, bouquets);
- wood + craft + place (fences, benches, towers);
- containers + carrying (basket, crate, cart, shelf);
- travel by boat or cart;
- writing signs;
- themed supplies (dinosaurs, eggs, stars, shells).

Combinations (a rocket from parts and a star, a cart from wood and wheels) give goals the child sets alone.

## For a 4-year-old who cannot read
- **No reading needed.** Every action is a picture button, and every line is spoken.
- **Big targets.** Tiles are at least 56 pt.
- **Words only where readable.** Signs use only words the child can decode. Missions never require reading unless the reading skill is the point (and then the word is spoken, never shown).

## Healthy retention
- **What brings the child back:**
  - things grew;
  - a friend may need help;
  - an unfinished project.
- **What we never use:**
  - streaks or "days in a row";
  - loss or wilting;
  - countdowns or timers;
  - currencies that can be bought;
  - notifications aimed at the child.
- A "not yet" never takes anything away.

## Territories (v0.12)
| Territory | What is special | Learning used |
|---|---|---|
| Garden | grow, water, harvest | counting, sharing |
| Workshop | workbench station | adding, groups |
| Library | shelves, the world book | reading |
| Harbour | boat travel, shells | comparing |
| House | hang your own drawings, trophies | — |
| Village of Sounds | stall station, reading orders | decoding |
| Forest of Numbers | pinecones, berries, logs | skip counting, make ten, doubles |
| Stage | give a show (drum, hat, puppet) | — |
| Beach | sand drawings, sandcastles | shapes |

## Out of scope for this slice
- Weather and seasons.
- Multiplayer visits.
- Rive animation (D-073).
- AI-assisted Speak & Build for ideas outside the 9 templates: possible later through the gateway, with the Cost Control Engine, and only as a choice among implemented templates (non-negotiable 2).
