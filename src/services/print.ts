import * as Print from 'expo-print';
import { Platform } from 'react-native';

/**
 * Opens the system print dialog (or "Save as PDF") for a printable sheet. Local only.
 * On the web, expo-print would print the whole app page, so the sheet is
 * printed from a hidden, sandboxed iframe holding only the sheet's HTML.
 */
export async function printHtml(html: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') return await printOnWeb(html);
    await Print.printAsync({ html });
    return true;
  } catch {
    return false;
  }
}

function printOnWeb(html: string): Promise<boolean> {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('sandbox', 'allow-modals allow-same-origin');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    frame.srcdoc = html;
    frame.onload = () => {
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
        resolve(true);
      } catch {
        resolve(false);
      } finally {
        setTimeout(() => frame.remove(), 60_000);
      }
    };
    document.body.appendChild(frame);
  });
}
