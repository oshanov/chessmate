import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

/** Open a link: a new tab on the web (relative paths allowed), the in-app browser on phones. */
export function openLink(url: string): void {
  if (Platform.OS === 'web') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  void WebBrowser.openBrowserAsync(url);
}
