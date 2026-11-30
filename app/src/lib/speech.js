// Japanese text-to-speech via the browser.

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Speaks text; calls onEnd when it finishes or fails. */
export function speak(text, onEnd = () => {}) {
  if (!canSpeak()) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ja-JP';
  u.rate = 0.85;
  const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.startsWith('ja'));
  if (v) u.voice = v;
  u.onend = u.onerror = onEnd;
  speechSynthesis.speak(u);
  return true;
}

export const stopSpeaking = () => canSpeak() && speechSynthesis.cancel();
