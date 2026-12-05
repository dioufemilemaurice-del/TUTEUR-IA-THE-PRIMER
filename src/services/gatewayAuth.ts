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
