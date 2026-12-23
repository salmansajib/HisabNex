/** The greeting for `hour` (0 to 24, fractions allowed). */
export function getGreeting(hour: number) {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  // Also through the night: "Good night" reads as a goodbye.
  return "Good evening";
}

/** Honorifics and prefixes that aren't what a person is called, e.g. the "Md" in "Md Salman". */
const NAME_PREFIX = /^(md|mohd|mohammad|mohammed|muhammad|mst|most|mosammat|mr|mrs|ms|dr)\.?$/i;

/** The name to greet someone by, or null when there is none. */
export function getFirstName(fullName: string | null | undefined) {
  const words = fullName?.trim().split(/\s+/).filter(Boolean) ?? [];
  return words.find((w) => !NAME_PREFIX.test(w)) ?? words[0] ?? null;
}
