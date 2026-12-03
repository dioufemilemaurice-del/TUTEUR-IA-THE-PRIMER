import { Redirect } from 'expo-router';

/** Kept for old links: the teacher's look is now chosen in the child's studio. */
export default function Customize() {
  return <Redirect href="/studio" />;
}
