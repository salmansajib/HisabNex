/** Who is behind the net position, as the lines in Home's main card. */

export type NetPerson = { id: string; name: string; /** Positive: they owe you. Negative: you owe them. */ balance: number };

export type NetStem = {
  /** The person's id, or "more-get" / "more-give" for a group. */
  id: string;
  /** The full name, or "11 more people". */
  name: string;
  /** What fits under a line. */
  label: string;
  balance: number;
  /** It stands for everyone on its side without a line of their own. */
  group: boolean;
};

/** What fits side by side on the narrowest phone. */
export const MOST_STEMS = 7;
/** The side with less money still gets this many, if it has them. */
const QUIET_SIDE = 3;

/** To the paisa, so a rounding error in a sum can't show up as a balance. */
const paisa = (n: number) => Math.round(n * 100) / 100;
const sum = (people: NetPerson[]) => paisa(people.reduce((s, p) => s + Math.abs(p.balance), 0));

/**
 * People who owe you first, then people you owe, the biggest first on each side. When there are
 * too many, the last line on a side carries everyone left over, so the lines always add up to
 * the totals. A side with anyone on it always has a line.
 */
export function netStems(everyone: NetPerson[]): NetStem[] {
  const people = everyone
    .map((p) => ({ ...p, balance: paisa(p.balance) }))
    .filter((p) => p.balance !== 0)
    .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
  const get = people.filter((p) => p.balance > 0);
  const give = people.filter((p) => p.balance < 0);

  const [main, quiet] = sum(get) >= sum(give) ? [get, give] : [give, get];
  const mainRoom = Math.min(main.length, MOST_STEMS - Math.min(quiet.length, QUIET_SIDE));
  const room = (side: NetPerson[]) => (side === main ? mainRoom : MOST_STEMS - mainRoom);

  const sides = [get, give].map((side) => {
    const folds = side.length > room(side);
    const shown = folds ? side.slice(0, room(side) - 1) : side;
    return { shown, rest: side.slice(shown.length) };
  });
  const names = sides.flatMap((s) => s.shown.map((p) => p.name));

  return sides.flatMap(({ shown, rest }) => [
    ...shown.map((p) => ({ ...p, label: shortName(p.name, names), group: false })),
    ...(rest.length > 0
      ? [
          {
            id: rest[0].balance > 0 ? "more-get" : "more-give",
            name: `${rest.length} more people`,
            label: `${rest.length} more`,
            balance: paisa(rest.reduce((s, p) => s + p.balance, 0)),
            group: true,
          },
        ]
      : []),
  ]);
}

/** Said before many names, so it tells nobody apart: "Md. Rahim" is "Rahim". */
const TITLES = /^(md|mohd|mst|mr|mrs|ms|dr)\.?$/i;

/** The first word of a name, with the next initial when someone else has the same one: "Shofir T". */
export function shortName(name: string, others: string[]) {
  const words = (n: string) => {
    const all = n.trim().split(/\s+/);
    return all.length > 1 && TITLES.test(all[0]) ? all.slice(1) : all;
  };
  const [first, second] = words(name);
  const same = others.filter((o) => words(o)[0].toLowerCase() === first.toLowerCase()).length > 1;
  return same && second ? `${first} ${[...second][0]}` : first;
}
