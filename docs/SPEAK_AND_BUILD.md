# Speak & Build — « J'ai une idée ! » (v0.11)

The child says an idea, or taps a picture, and Leon turns it into a project the child builds in their own world. Code: `src/core/world/build.ts` and `src/app/idea.tsx`.

## What it is — and what it is not
- **A local keyword matcher, not AI.** `understandIdea(text)` normalises the text (lower case, accents removed) and ranks 9 project templates by keyword hits in en, fr, es and pt:
  - dinosaur park, castle, rocket, flower garden, orchard
  - sea trip, jam shop, vehicle yard, story book
- **No model is called** and no audio or text leaves the device. The screen says: "Ideas are understood on this device."
- **When nothing matches,** Leon says so honestly (`notYetLine`: "I don't know how to build that yet") and offers real choices. Leon never pretends to understand.
- **The microphone** appears only with the parent's voice consent and when on-device recognition is available. Otherwise the child picks a picture card, so no reading is required.

## From idea to project
- **Starting a project.** `startProject` records a `ProjectState`. Its baseline is the current count of each kind involved, so only things built *after* the idea count.
- **Steps** are concrete, countable goals:
  - have N things;
  - put N things inside a container;
  - write a sign;
  - add a book.
- **Size.** N is sized to the child (`childN`): 3 when they count to 5, else 5, capped per template.
- **Progress.** The project card shows each step with a picture and spoken text ("1/3", then ✓). `settleProjects` marks the project done from the world state alone.
- **Interests.** Choosing an idea stores the theme as an interest with provenance `learner` (`themes.ts`). Missions and supplies then lean towards that theme (dinosaurs, castles, space, sea, vehicles, nature). Parents can see and remove interests in the parent space.

## A book about my world
`worldBook` (`story.ts`) writes a short book from what is really in the child's world:
- counts on the ground, the sign's words, finished projects and friends helped;
- if there is too little to say, there is no book;
- it is labelled "written from your world, not by an AI".
