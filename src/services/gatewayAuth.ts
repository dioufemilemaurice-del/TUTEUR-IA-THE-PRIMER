/**
 * The family's device token, sent to the family's own gateway on connected
 * calls so the gateway's cost engine can apply the family's plan allowance
 * (D-071). It names a device of a family, never a child. Without it, calls
 * count as anonymous free-plan calls, for which paid AI is off.
 */
let token: string | null = null;

export function setFamilyToken(t: string | null | undefined) {
  token = t ?? null;
}
export const familyToken = () => token ?? undefined;
export function authHeader(): Record<string, string> {
  return token ? { authorization: `Bearer ${token}` } : {};
}

let onIssued: ((t: string) => void) | null = null;
/** The app registers how to keep a token the gateway issues (saved in the household). */
export function onTokenIssued(fn: ((t: string) => void) | null) {
  onIssued = fn;
}
/** A token issued by the gateway after a confirmed purchase, for a device that had none. */
export function adoptIssuedToken(t: unknown) {
  if (typeof t !== 'string' || t.length < 16 || t.length > 200 || token) return;
  token = t;
  onIssued?.(t);
}
