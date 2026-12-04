/**
 * LEON plans (product bible §11). Data only in this build: nothing is sold,
 * nothing is locked. Rules for when purchases are switched on (D-024):
 * - purchases happen only through the App Store / Google Play, only from the
 *   parent space, behind the parental gate;
 * - the free plan keeps a complete learning path (no "teaser" programme);
 * - no countdowns, no "last chance", no child-facing upsell, ever;
 * - price, renewal and how to cancel are shown before any purchase.
 */
export interface Plan {
  id: 'free' | 'family' | 'school';
  name: string;
  price: string;
  includes: string[];
}

export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'LEON Free',
    price: 'Free',
    includes: ['1 child', 'The full reading and maths path in one language', 'Leon’s Island, the story and the library', 'Weekly report on this device'],
  },
  {
    id: 'family',
    name: 'LEON Family',
    price: 'Proposed: US$7.99/month or US$59.99/year, regional prices (set in the stores)',
    includes: ['Up to 4 children', 'All teaching languages', 'Connected AI: new decodable stories and extra explanations', 'Encrypted sync between the family’s devices', 'Share progress with a class (alias only)'],
  },
  {
    id: 'school',
    name: 'LEON School',
    price: 'Free for teachers during testing',
    includes: ['Class codes', 'Progress counts per child alias — no names, no answers, no audio'],
  },
];
