import { describe, expect, it } from "vitest";
import { Fraction } from "./fraction";

describe("fraction construction", () => {
  it.for([
    [ 7n,  3n,  1n],
    [ 7n, -3n, -1n],
    [-7n,  3n, -1n],
    [-7n, -3n,  1n],
  ])("should simplify signs (%i, %i) -> %i", ([a, b, expected]) => {
    const frac = new Fraction(a, b);
    expect(frac.sign).toEqual(expected);
    expect(frac.numerator).toEqual(7n);
    expect(frac.denominator).toEqual(3n);
  });

  it("should simplify numerator and denominator", () => {
    const frac = new Fraction(-18n, 12n);
    expect(frac.sign).toEqual(-1n);
    expect(frac.numerator).toEqual(3n);
    expect(frac.denominator).toEqual(2n);
  });

  it("should simplify denominator when numerator is 0", () => {
    const frac = new Fraction(0n, 12n);
    expect(frac.sign).toEqual(1n);
    expect(frac.numerator).toEqual(0n);
    expect(frac.denominator).toEqual(1n);
  });

  it("should throw an error when denominator is 0", () => {
    expect(() => new Fraction(3n, 0n)).toThrow();
  });
});

describe("fraction addition", () => {
  it.for([
    [ 7n, 3n, 7n, 3n,14n, 3n],
    [ 7n, 3n, 8n, 3n, 5n, 1n],
    [ 7n,12n, 8n,15n,67n,60n],
    [ 7n,12n,-8n,15n, 1n,20n],
    [-7n,12n, 8n,15n,-1n,20n],
  ])("(%i/%i) + (%i/%i) = (%i/%i)", ([an, ad, bn, bd, en, ed]) => {
    const a = new Fraction(an, ad);
    const b = new Fraction(bn, bd);
    const c = Fraction.add(a, b);
    const e = new Fraction(en, ed);
    expect(c.sign).toEqual(e.sign);
    expect(c.numerator).toEqual(e.numerator);
    expect(c.denominator).toEqual(e.denominator);
  });
});

describe("fraction subtraction", () => {
  it.for([
    [ 7n, 3n,-7n, 3n,14n, 3n],
    [ 7n, 3n,-8n, 3n, 5n, 1n],
    [ 7n,12n,-8n,15n,67n,60n],
    [ 7n,12n, 8n,15n, 1n,20n],
    [-7n,12n,-8n,15n,-1n,20n],
  ])("(%i/%i) - (%i/%i) = (%i/%i)", ([an, ad, bn, bd, en, ed]) => {
    const a = new Fraction(an, ad);
    const b = new Fraction(bn, bd);
    const c = Fraction.subtract(a, b);
    const e = new Fraction(en, ed);
    expect(c.sign).toEqual(e.sign);
    expect(c.numerator).toEqual(e.numerator);
    expect(c.denominator).toEqual(e.denominator);
  });
});

describe("fraction multiplication", () => {
  it.for([
    [ 2n, 3n, 5n, 7n,10n,21n],
    [ 2n,-3n,15n,14n,-5n, 7n],
  ])("(%i/%i) * (%i/%i) = (%i/%i)", ([an, ad, bn, bd, en, ed]) => {
    const a = new Fraction(an, ad);
    const b = new Fraction(bn, bd);
    const c = Fraction.multiply(a, b);
    const e = new Fraction(en, ed);
    expect(c.sign).toEqual(e.sign);
    expect(c.numerator).toEqual(e.numerator);
    expect(c.denominator).toEqual(e.denominator);
  });
});

describe("fraction division", () => {
  it.for([
    [ 2n, 3n, 7n, 5n,10n,21n],
    [ 2n,-3n,14n,15n,-5n, 7n],
  ])("(%i/%i) / (%i/%i) = (%i/%i)", ([an, ad, bn, bd, en, ed]) => {
    const a = new Fraction(an, ad);
    const b = new Fraction(bn, bd);
    const c = Fraction.divide(a, b);
    const e = new Fraction(en, ed);
    expect(c.sign).toEqual(e.sign);
    expect(c.numerator).toEqual(e.numerator);
    expect(c.denominator).toEqual(e.denominator);
  });
});

describe("fraction comparison", () => {
  it("should work for equivalent fractions", () => {
    const a = new Fraction(1n, 2n);
    const b = new Fraction(2n, 4n);
    expect(Fraction.equals(a, b)).toBeTruthy();
    expect(Fraction.lessThan(a, b)).toBeFalsy();
    expect(Fraction.greaterThan(a, b)).toBeFalsy();
  });

  it("should depend on sign", () => {
    const a = new Fraction(1n, 2n);
    const b = new Fraction(-2n, 4n);
    expect(Fraction.equals(a, b)).toBeFalsy();
    expect(Fraction.lessThan(a, b)).toBeFalsy();
    expect(Fraction.greaterThan(a, b)).toBeTruthy();
  });

  it("should depend on numerator when denominators are equal", () => {
    const a = new Fraction(1n, 3n);
    const b = new Fraction(2n, 3n);
    expect(Fraction.equals(a, b)).toBeFalsy();
    expect(Fraction.lessThan(a, b)).toBeTruthy();
    expect(Fraction.greaterThan(a, b)).toBeFalsy();
  });

  it("should depend on denominator when numerators are equal", () => {
    const a = new Fraction(1n, 2n);
    const b = new Fraction(1n, 3n);
    expect(Fraction.equals(a, b)).toBeFalsy();
    expect(Fraction.lessThan(a, b)).toBeFalsy();
    expect(Fraction.greaterThan(a, b)).toBeTruthy();
  });
});