# Generative interface — LEON Canvas

Contract: `src/core/canvas/actions.ts`, version **1.0.0** (`ACTION_CONTRACT_VERSION`). Renderer: `src/ui/canvas/` (`scene.ts` reducer, `Board.tsx`, `Primitives.tsx`, `useLessonRunner.ts`).

## Envelope
```json
{ "v": "1", "actions": [ { "type": "say", "text": "…", "pose": "point" }, … ] }
```
Between 1 and 24 actions. Every action is a strict zod object, so unknown fields are rejected.

## Actions
`say`, `clear_scene`, `set_teacher_pose`, `show_objects`, `animate_objects`, `group_objects`, `show_number_line`, `show_letter`, `show_word`, `highlight_grapheme`, `blend_phonemes`, `create_interactive_exercise`, `display_story`, `change_explanation`, `wait_for_user_action`, `assess_response`, `update_mastery` (17).

`MODEL_CALLABLE` is the subset a remote proposal may contain. `assess_response` and `update_mastery` are **app-only**: a model can never grade the child or change mastery.

## Validation (in addition to schemas)
- Ids referenced by `animate_objects`, `group_objects` and `highlight_grapheme` must exist on the board.
- Picture ids must exist in the illustration set.
- Number-line values must lie within the line's bounds.
- An exercise's answer must be one of its choices. Count answers must match `n?\d{1,2}`.
- All spoken and displayed text passes `screenTeacherText`.
- Rejected actions are dropped and reported. If nothing valid remains, the deterministic fallback runs.

The tests include adversarial envelopes: unknown action types, injected fields, links in text, out-of-range numbers, and an answer that is not among the choices.

## Rendering
`useLessonRunner` executes actions in order. `say` waits for the speech to end, while visual actions animate and continue. A cancel token stops a running sequence when the child answers or leaves. The whole envelope is re-validated before execution, so no path reaches the screen unchecked.

## Versioning
Adding an action is a minor version. Changing a field's meaning is a major version, and the gateway and app must agree on the version (`v`).
