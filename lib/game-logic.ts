export type Mode = "snake" | "linear";
export function turnOrder(ids: string[], rounds: number, mode: Mode): string[] {
  if (!Number.isInteger(rounds) || rounds < 1) return [];
  return Array.from({length:rounds}, (_, round) => mode === "snake" && round % 2 ? [...ids].reverse() : [...ids]).flat();
}
export function winners(ids: string[], votes: {target:string}[]): string[] {
  const counts = ids.map(id => ({id, count:votes.filter(v => v.target === id).length}));
  const max = Math.max(0, ...counts.map(x => x.count));
  return counts.filter(x => x.count === max).map(x => x.id);
}
export function formatCode(value:string): string { return value.toUpperCase().replace(/[^A-Z]/g,"").slice(0,4); }
