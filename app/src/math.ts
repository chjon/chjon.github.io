export function gcd(a: bigint, b: bigint) {
  if (a == 0n) return b;
  return gcd(b % a, a);
}

export function lcm(a: bigint, b: bigint) {
  const abGCD = gcd(a, b);
  const aFactor = a / abGCD;
  const bFactor = b / abGCD;
  return aFactor * bFactor * abGCD;
}