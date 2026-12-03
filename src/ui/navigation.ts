import { router } from 'expo-router';

/** Returns to the teacher with a clean history: one home screen, never a stack of them. */
export function goHome() {
  if (router.canDismiss()) router.dismissAll();
  router.replace('/home');
}
