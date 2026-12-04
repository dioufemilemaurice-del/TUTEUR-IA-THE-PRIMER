import { Redirect } from 'expo-router';

/** Kept for old links: the teacher's look is now chosen in the child's studio. */
export default function Customize() {
  return <Redirect href="/studio" />;
}

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
