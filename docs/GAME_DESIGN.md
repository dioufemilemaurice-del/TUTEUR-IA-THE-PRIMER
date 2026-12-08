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

## The 3D world (v0.13, `docs/WORLD_3D.md`)
### Five loops
1. **Second loop — tap and see.** Tap a tree → wood pops into the bag; tap the ground → a fence pops up.
2. **Minute loop — gather and build.** Gather wood and stone, place a building, see a villager walk past it.
3. **Session loop — help someone.** A gold bubble: Bao needs 2 apples on the train. Load them, the train leaves, the reward arrives. One skill used, checked by the brain.
4. **Day loop — the village lives.** Apples ripen (up to 8 hours, never lost), villagers change places with the time of day, a new request appears tomorrow, not today.
5. **Long loop — my places grow.** Eight places (farm, railway, market, library, workshop, home, nature, dinosaur park) each have goals the child sees fill up; Speak & Build projects turn ideas into neighbourhoods.

### Three reference children (fictional cases used to check the design, not real data)
- **Adam, 4, cannot read yet.** Opens « Mon monde », taps trees and animals, builds fences and a well by picture. *Une idée !* by picture chips ("zoo"). Requests he gets: count to 5 (apples), left/right. Everything is spoken; no line needs reading.
- **Awa, 6, learning to decode.** Says "une ferme avec des vaches près de la rivière"; the plan appears as gold ghosts near the river. Mira's book request asks her to read a decodable word she met in lessons; three tries, then "not yet" without loss. Her parent sees "used in a new situation" once she reads it in the village.
- **Sarah, 8, fluent reader, strong in maths.** Adds wagons (counting to 10), tables for a party (groups), compares piles; unlocks the windmill (adding within 10) and the lighthouse (10 words read). Builds a second station; the train stops there.

## Out of scope for this slice
- Weather and seasons.
- Multiplayer visits.
- Rive animation (D-073).
- AI-assisted Speak & Build for ideas outside the 9 templates: possible later through the gateway, with the Cost Control Engine, and only as a choice among implemented templates (non-negotiable 2).
