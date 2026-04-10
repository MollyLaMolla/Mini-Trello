export const ORDER_STEP = 1024;

export function getIntermediateOrder(previous?: number, next?: number) {
  if (previous === undefined && next === undefined) {
    return ORDER_STEP;
  }

  if (previous === undefined) {
    return next! - ORDER_STEP;
  }

  if (next === undefined) {
    return previous + ORDER_STEP;
  }

  const midpoint = Math.floor((previous + next) / 2);

  if (midpoint <= previous || midpoint >= next) {
    return null;
  }

  return midpoint;
}