export type ReadingOrder = "linear" | "random";

export function parseOrder(value: unknown): ReadingOrder | undefined {
  return value === "random" ? "random" : value === "linear" ? "linear" : undefined;
}

/**
 * Picks the next piece to show.
 * - linear: steps through `ids` in order and wraps around at either end.
 * - random: any other piece in the collection (never the current one when there's a choice).
 */
export function pickNext(
  ids: readonly string[],
  currentId: string | null,
  order: ReadingOrder,
  direction: 1 | -1 = 1,
  rand: () => number = Math.random,
): string | null {
  if (ids.length === 0) return null;
  if (order === "random") {
    const pool = ids.filter((id) => id !== currentId);
    if (pool.length === 0) return ids[0] ?? null;
    return pool[Math.floor(rand() * pool.length)] ?? null;
  }
  const index = currentId ? ids.indexOf(currentId) : -1;
  if (index === -1) return (direction === 1 ? ids[0] : ids[ids.length - 1]) ?? null;
  return ids[(index + direction + ids.length) % ids.length] ?? null;
}
