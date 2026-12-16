export const KONAMI: readonly string[] = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

/** Feeds keys one at a time; returns true when the last keys typed are the full sequence. */
export function createSequenceMatcher(sequence: readonly string[] = KONAMI) {
  let recent: string[] = [];
  return (key: string): boolean => {
    recent = [...recent, key.length === 1 ? key.toLowerCase() : key].slice(-sequence.length);
    if (recent.length === sequence.length && recent.every((k, i) => k === sequence[i])) {
      recent = [];
      return true;
    }
    return false;
  };
}
