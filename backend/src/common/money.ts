export function shareOf(fareTotal: number, members: number) {
  const count = Number.isFinite(members) && members > 0 ? members : 1;
  return Math.ceil(fareTotal / count);
}
