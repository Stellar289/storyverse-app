// House rule: the em dash is never shown in text the app writes. This turns it into ordinary punctuation.
export function noDash(s: string): string {
  return s
    .replace(/\s*—\s*/g, ', ')
    .replace(/\s*―\s*/g, ', ')
    .replace(/,\s*,/g, ',')
    .replace(/,\s*([.!?;:])/g, '$1');
}
export const NO_DASH_RULE = ' Never use the em dash character. Use a comma, colon, semicolon or full stop instead.';
