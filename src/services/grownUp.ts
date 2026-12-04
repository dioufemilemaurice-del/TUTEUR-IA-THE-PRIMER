/**
 * Remembers, in memory only, that a grown-up just passed the parental gate, so
 * a grown-up flow (setup → results → LEON Plus) does not ask twice in a row.
 * It expires after a few minutes and is never stored.
 */
let passedAt = 0;
export const markGrownUp = () => {
  passedAt = Date.now();
};
export const grownUpRecently = (ms = 10 * 60_000) => Date.now() - passedAt < ms;
export const forgetGrownUp = () => {
  passedAt = 0;
};
