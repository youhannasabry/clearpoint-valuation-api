export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function roundToNearest(value: number, nearest: number) {
  return Math.round(value / nearest) * nearest;
}

export function stddev(nums: number[]): number {
  if (nums.length < 2) return 0;
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  const variance =
    nums.reduce((acc, n) => acc + Math.pow(n - mean, 2), 0) / (nums.length - 1);
  return Math.sqrt(variance);
}
