function abs(a: bigint) {
  return a > 0 ? a : -a;
}

function gcd(a: bigint, b: bigint) {
  if (a == 0n) return b;
  return gcd(b % a, a);
}

export class Fraction {
  private _sign: -1n | 1n;
  private _numerator: bigint;
  private _denominator: bigint;

  constructor(numerator: bigint, denominator: bigint) {
    if (denominator == 0n)
      throw new Error("Cannot divide by 0");
    this._sign = ((numerator >= 0) == (denominator > 0)) ? 1n : -1n;
    this._numerator = abs(numerator);
    this._denominator = abs(denominator);
    const ndGCD = gcd(this._numerator, this._denominator);
    this._numerator /= ndGCD;
    this._denominator /= ndGCD;
  }

  toString(): string {
    return `${this._sign < 0 ? '-' : '+'}${this._numerator}/${this._denominator}`;
  }

  evaluate(): { quotient: bigint, remainder: bigint } {
    const r = this._numerator % this._denominator;
    const q = (this._numerator - r) / this._denominator;
    const quotient = this._sign * q;
    const remainder = (this._sign > 0 || r == 0n) ? r : (this._denominator - r);
    return { quotient, remainder };
  }

  get sign() {
    return this._sign;
  }

  get numerator() {
    return this._numerator;
  }

  get denominator() {
    return this._denominator;
  }

  private static additiveInverse(a: Fraction): Fraction {
    return new Fraction(-a._sign * a._numerator, a._denominator);
  }

  private static multiplicativeInverse(a: Fraction): Fraction {
    return new Fraction(a._sign * a._denominator, a._numerator);
  }

  static add(a: Fraction, b: Fraction): Fraction {
    const adbdGCD = gcd(a._denominator, b._denominator);
    const aMult = b._denominator / adbdGCD;
    const bMult = a._denominator / adbdGCD;
    return new Fraction(
      a._sign * a._numerator * aMult + b._sign * b._numerator * bMult,
      adbdGCD * aMult * bMult
    );
  }

  static subtract(a: Fraction, b: Fraction): Fraction {
    return Fraction.add(a, Fraction.additiveInverse(b));
  }

  static multiply(a: Fraction, b: Fraction): Fraction {
    const sign = (a._sign == b._sign) ? 1n : -1n;
    const anbdGCD = gcd(a._numerator, b._denominator);
    const bnadGCD = gcd(b._numerator, a._denominator);
    return new Fraction(
      sign * (a._numerator / anbdGCD) * (b._numerator / bnadGCD),
      (b._denominator / anbdGCD) * (a._denominator / bnadGCD)
    );
  }

  static divide(a: Fraction, b: Fraction): Fraction {
    return Fraction.multiply(a, Fraction.multiplicativeInverse(b));
  }

  static equals(a: Fraction, b: Fraction): boolean {
    return (
      a._sign == b._sign &&
      a._numerator == b._numerator &&
      a._denominator == b._denominator
    );
  }

  static lessThan(a: Fraction, b: Fraction): boolean {
    const diff = Fraction.subtract(a, b);
    return diff._sign < 0 && diff._numerator != 0n;
  }

  static greaterThan(a: Fraction, b: Fraction): boolean {
    const diff = Fraction.subtract(a, b);
    return diff._sign > 0 && diff._numerator != 0n;
  }
}