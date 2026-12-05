# 0006 Rationale: editor feel

## Context

The editor matches the board in type, colour and layout, and the dark theme follows tokens. It still feels assembled rather than designed. Measured in the real window: PassUI buttons run a 0.65s spring, sidebar rows use the 200ms standard tokens, and the handwriting bar uses the same numbers hard coded through motion/react. The slash menu, table row, link popover content, new blocks and note switches have no motion. Controls are 30px with icons sized per call, there is no coarse pointer variant although the product shares one web UI with mobile, and three differently made floating bars can show together. The page bottom padding (20px) is smaller than the pill plus its offset, so the last lines slide under it.

## Options considered

### Option 1: Springs for controls, quick eased fades for appearing surfaces, stillness for text (chosen)

**Pros**:
- Follows PassUI's rule that a spring and a transition must not both drive one number.
- Text stays calm, which is what a notebook is for.
- Everything already has a token, so nothing is invented.

**Cons**:
- Needs one exit-capable mechanism (motion/react) kept in step with Reduce Motion.

### Option 2: Springs on everything that moves

**Pros**: One feel, simplest rule.
**Cons**: Menus and blocks overshoot, which reads playful next to long text; overshoot on height changes shifts the lines under it.

### Option 3: Almost no motion

**Pros**: Least work, no risk to typing.
**Cons**: The mismatch between PassUI's springy controls and everything else stays; things still "appear" abruptly.

### Sizes: per-call overrides (today) versus a context scale with pointer variants (chosen)

Per-call sizing produced several rounds of tuning without convergence. A scale decided once, by context and pointer, gives the same answer to "relative to the perspective" in every place and covers touch without a second design.

## Notes

- The earlier idea that tapping a tool takes focus from the editor was tested and is not true in the real window; focus stays in the note.
- The glass look on the handwriting bar is the one surface PassUI cannot reproduce, which is why the recipe drops it rather than extends PassUI.
