# Vision

**LEON — the personal AI teacher for every human.**

A child opens the app and finds a teacher who knows them: what they practised yesterday, what was hard, which explanation finally made it click. LEON teaches one thing at a time, shows instead of tells, lets the child touch and move things, and changes its explanation when the first one doesn't work. It never pretends to be human and never manipulates.

## First market
US English-speaking children aged 4–7, learning to read (phonemic awareness → letter sounds → decoding → decodable sentences → literal comprehension), with an early-math track (counting, addition within 10). French reading is the second language and is already present in a smaller form.

## What makes it different
- **A teacher, not a game.** The hero of the screen is the teacher and the shared board, not points or coins.
- **Memory that is real.** Every "last time we…" sentence comes from recorded observations. Parents can read, export and delete everything.
- **Explanations that adapt.** A miss leads to a different representation (sound slide, word building, objects joining, number line), not the same one louder.
- **AI with a short leash.** The model chooses and phrases; the app validates, renders and assesses. The app works fully without AI.

## Long-term
The core (`src/core`) is subject-agnostic: skills with prerequisites, a knowledge tracer, explanation strategies and a canvas action contract. New subjects add skills, generators and strategies without rewriting the agent.
