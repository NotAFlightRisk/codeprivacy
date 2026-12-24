import type { Watch } from '#lib/data/types.ts';

export type Outcome = { found: true; hash?: string } | { found: false } | { failed: string };

/** What a day's look at a source does to its status. A new reading starts it afresh */
export function next(
  before: Watch | undefined,
  outcome: Outcome,
  read: string,
  today: string
): Watch {
  const { failed, ...kept }: Watch = before?.read === read ? before : { read };

  // a quote can't go missing from a page we've never once seen it on
  const blind = !('failed' in outcome) && !outcome.found && !kept.found;
  const sight: Outcome = blind ? { failed: "can't see the quote" } : outcome;
  if ('failed' in sight) {
    const days = failed?.last === today ? failed.days : (failed?.days ?? 0) + 1;
    const why = sight.failed;
    return { ...kept, failed: { since: failed?.since ?? today, last: today, days, why } };
  }

  const { changed = today, what: _, ...rest } = kept;
  if (!sight.found) return { ...rest, changed, what: 'gone' };
  const hash = rest.hash ?? sight.hash;
  // no hash now means the quote's only left in the page's code, not in what you can read
  const moved = sight.hash !== hash;
  return {
    ...rest,
    ...(hash && { hash }),
    found: today,
    ...(moved && { changed, what: 'around' })
  };
}
