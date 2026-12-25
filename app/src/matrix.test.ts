import { describe, it, expect } from "vitest";
import { Matrix } from "./matrix";
import { Fraction } from "./fraction";

const Fractions = {
  ZERO: new Fraction(0n, 1n),
  ONE: new Fraction(1n, 1n),
};

describe("matrix inversion", () => {
  it("should work for invertible square matrices", () => {
    const m = new Matrix(2, 2);
    m.data[0] = new Fraction(2n, 1n); m.data[1] = new Fraction(3n, 1n);
    m.data[2] = new Fraction(4n, 1n); m.data[3] = new Fraction(5n, 1n);

    const result = Matrix.invert(m);
    expect(result).not.toBeNull();
    const { inverse: i, free: f } = result!;
    expect(Fraction.equals(i.data[0], new Fraction(-5n, 2n))).toBeTruthy();
    expect(Fraction.equals(i.data[1], new Fraction( 3n, 2n))).toBeTruthy();
    expect(Fraction.equals(i.data[2], new Fraction( 2n, 1n))).toBeTruthy();
    expect(Fraction.equals(i.data[3], new Fraction(-1n, 1n))).toBeTruthy();
    expect(f.numRows).toEqual(2);
    expect(f.data[0]).toEqual(Fractions.ZERO);
    expect(f.data[1]).toEqual(Fractions.ZERO);
  });

  it("should work for wide matrices", () => {
    const m = new Matrix(1, 2);
    m.data[0] = new Fraction(2n, 1n);
    m.data[1] = new Fraction(3n, 1n);

    const result = Matrix.invert(m);
    expect(result).not.toBeNull();
    const { inverse: i, free: f } = result!;
    expect(i.numRows).toEqual(2);
    expect(i.numCols).toEqual(2);
    expect(Fraction.equals(i.data[0], new Fraction( 1n, 2n))).toBeTruthy();
    expect(Fraction.equals(i.data[1], new Fraction(-3n, 2n))).toBeTruthy();
    expect(Fraction.equals(i.data[2], new Fraction( 0n, 1n))).toBeTruthy();
    expect(Fraction.equals(i.data[3], new Fraction( 1n, 1n))).toBeTruthy();
    expect(f.numRows).toEqual(2);
    expect(f.data[0]).toEqual(Fractions.ZERO);
    expect(f.data[1]).toEqual(Fractions.ONE);
  });

  it("should work for pseudoinvertible square matrices", () => {
    const m = new Matrix(2, 2);
    m.data[0] = new Fraction(2n, 1n);
    m.data[1] = new Fraction(3n, 1n);
    m.data[2] = new Fraction(4n, 1n);
    m.data[3] = new Fraction(6n, 1n);

    const result = Matrix.invert(m);
    expect(result).not.toBeNull();
    const { inverse: i, free: f } = result!;
    expect(i.numRows).toEqual(2);
    expect(i.numCols).toEqual(2);
    expect(Fraction.equals(i.data[0], new Fraction( 1n, 2n))).toBeTruthy();
    expect(Fraction.equals(i.data[1], new Fraction(-3n, 2n))).toBeTruthy();
    expect(Fraction.equals(i.data[2], new Fraction( 0n, 1n))).toBeTruthy();
    expect(Fraction.equals(i.data[3], new Fraction( 1n, 1n))).toBeTruthy();
    expect(f.numRows).toEqual(2);
    expect(f.data[0]).toEqual(Fractions.ZERO);
    expect(f.data[1]).toEqual(Fractions.ONE);
  });

  it("should work for bigger pseudoinvertible square matrices", () => {
    const m = new Matrix(4, 6);
    m.data[0 * 6 + 0] = new Fraction(1n, 1n);
    m.data[0 * 6 + 1] = new Fraction(0n, 1n);
    m.data[0 * 6 + 2] = new Fraction(-1n, 1n);
    m.data[0 * 6 + 3] = new Fraction(0n, 1n);
    m.data[0 * 6 + 4] = new Fraction(0n, 1n);
    m.data[0 * 6 + 5] = new Fraction(0n, 1n);

    m.data[1 * 6 + 0] = new Fraction(0n, 1n);
    m.data[1 * 6 + 1] = new Fraction(1n, 1n);
    m.data[1 * 6 + 2] = new Fraction(-1n, 1n);
    m.data[1 * 6 + 3] = new Fraction(0n, 1n);
    m.data[1 * 6 + 4] = new Fraction(0n, 1n);
    m.data[1 * 6 + 5] = new Fraction(0n, 1n);

    m.data[2 * 6 + 0] = new Fraction(1n, 1n);
    m.data[2 * 6 + 1] = new Fraction(0n, 1n);
    m.data[2 * 6 + 2] = new Fraction(0n, 1n);
    m.data[2 * 6 + 3] = new Fraction(1n, 1n);
    m.data[2 * 6 + 4] = new Fraction(-1n, 1n);
    m.data[2 * 6 + 5] = new Fraction(0n, 1n);

    m.data[3 * 6 + 0] = new Fraction(0n, 1n);
    m.data[3 * 6 + 1] = new Fraction(0n, 1n);
    m.data[3 * 6 + 2] = new Fraction(0n, 1n);
    m.data[3 * 6 + 3] = new Fraction(2n, 1n);
    m.data[3 * 6 + 4] = new Fraction(0n, 1n);
    m.data[3 * 6 + 5] = new Fraction(-1n, 1n);

    const result = Matrix.invert(m);
    expect(result).not.toBeNull();
    const { inverse: i, free: f } = result!;
    expect(i.numRows).toEqual(6);
    expect(i.numCols).toEqual(6);
    console.log(i.toString());
    expect(f.numRows).toEqual(6);
    expect(f.data[0]).toEqual(Fractions.ZERO);
    expect(f.data[1]).toEqual(Fractions.ZERO);
    expect(f.data[2]).toEqual(Fractions.ZERO);
    expect(f.data[3]).toEqual(Fractions.ZERO);
    expect(f.data[4]).toEqual(Fractions.ONE);
    expect(f.data[5]).toEqual(Fractions.ONE);
  });
});