import { Fraction } from "./fraction";

type MatrixInitializer = "ZERO" | "IDENTITY" | "LAZY";

export const Fractions = {
  ZERO: new Fraction(0n, 1n),
  ONE: new Fraction(1n, 1n),
};


export class Matrix {
  numRows: number;
  numCols: number;
  data: Array<Fraction>;

  constructor(numRows: number, numCols: number, matrixInitializer: MatrixInitializer = "ZERO") {
    if (numRows <= 0) throw new Error(`Expected numRows to be positive; got ${numRows}`);
    if (numCols <= 0) throw new Error(`Expected numCols to be positive; got ${numCols}`);
    this.numRows = numRows;
    this.numCols = numCols;
    
    if (matrixInitializer == "LAZY") {
      this.data = [];
      return;
    }

    this.data = new Array(this.numRows * this.numCols);
    this.data.fill(Fractions.ZERO);

    if (matrixInitializer == "IDENTITY")
      for (let i = 0; i < Math.min(numRows, numCols); i++)
        this.set(i, i, Fractions.ONE);
  }

  get(row: number, col: number) {
    if (row < 0 || row >= this.numRows) throw new Error(`Expected row between 0 and ${this.numRows}; got ${row}`);
    if (col < 0 || col >= this.numCols) throw new Error(`Expected col between 0 and ${this.numCols}; got ${col}`);
    return this.data[row * this.numCols + col];
  }

  set(row: number, col: number, val: Fraction) {
    if (row < 0 || row >= this.numRows) throw new Error(`Expected row between 0 and ${this.numRows}; got ${row}`);
    if (col < 0 || col >= this.numCols) throw new Error(`Expected col between 0 and ${this.numCols}; got ${col}`);
    this.data[row * this.numCols + col] = val;
  }

  toString(): string {
    const parts: Array<string> = [];
    parts.push('[');
    for (let r = 0; r < this.numRows; r++) {
      parts.push('  ' + this.data.slice(r * this.numCols, (r + 1) * this.numCols).join(','));
    }
    parts.push(']');
    return parts.join('\n');
  }

  static clone(m: Matrix): Matrix {
    const clone = new Matrix(m.numRows, m.numCols, "LAZY");
    clone.data = m.data.slice(0, m.numRows * m.numCols);
    return clone;
  };

  // Row operations

  swapRows(row1: number, row2: number) {
    let tmp: Fraction | null = null;
    for (let i = 0; i < this.numCols; i++) {
      tmp = this.get(row1, i);
      this.set(row1, i, this.get(row2, i));
      this.set(row2, i, tmp);
    }
  }

  multiplyRow(row: number, scaleFactor: Fraction) {
    for (let i = 0; i < this.numCols; i++) {
      this.set(row, i, Fraction.multiply(this.get(row, i), scaleFactor));
    }
  }

  subtractScaledRow(row1: number, scaleFactor: Fraction, row2: number) {
    for (let i = 0; i < this.numCols; i++) {
      this.set(row1, i, Fraction.subtract(this.get(row1, i), Fraction.multiply(this.get(row2, i), scaleFactor)));
    }
  }

  /**
   * Use row-reduction to determine the inverse if it exists, identify free
   * variables that must be specified to invert the matrix if there are
   * multiple solutions, or determine whether the inverse does not exist.
   * @param m the matrix to invert
   * @returns the inverse matrix
   * @returns a boolean vector where the entry is 1 if the column variable
   * is free (matrix underconstrained), or 0 if it is fixed.
   * @returns null if the inverse does not exist (matrix overconstrained).
   */
  static invert(m: Matrix): { inverse: Matrix, free: Vector } | null {
    if (m.numRows > m.numCols) return null;

    const inverse: Matrix = new Matrix(m.numCols, m.numCols);
    const free: Vector = new Vector(m.numCols);
    const clone = Matrix.clone(m);

    // Perform row reduction on the augmented matrix [ clone | inverse ]
    for (let i = 0; i < clone.numCols; i++) {
      // Find a row where the entry at column i is non-zero
      let j;
      for (j = i; j < clone.numRows; j++) {
        if (!Fraction.equals(clone.get(j, i), Fractions.ZERO))
          break;
      }

      // Add a row to the end if the variable is free
      if (j == clone.numRows) {
        free.data[i] = Fractions.ONE;
        clone.numRows++;
        inverse.numRows++;
        for (let k = 0; k < clone.numCols; k++) {
          clone.data.push(k == i ? Fractions.ONE : Fractions.ZERO);
          inverse.data.push(Fractions.ZERO);
        }
      }

      // Bring the row up to row i and scale it so that the leading entry is unity
      clone.swapRows(j, i);
      inverse.swapRows(j, i);
      const scaleFactor = Fraction.multiplicativeInverse(clone.get(i, i));
      clone.multiplyRow(i, scaleFactor);
      inverse.set(i, i, Fraction.add(inverse.get(i, i), Fractions.ONE));
      inverse.multiplyRow(i, scaleFactor);

      // Subtract from all other rows
      for (j = 0; j < clone.numRows; j++) {
        const colValue = clone.get(j, i);
        if (j == i) continue;
        if (Fraction.equals(colValue, Fractions.ZERO)) continue;

        clone.subtractScaledRow(j, colValue, i);
        inverse.subtractScaledRow(j, colValue, i);
      }
    }

    // Drop extra rows
    inverse.numRows = inverse.numCols;

    return { inverse, free };
  }

  static multiply(a: Matrix, b: Matrix) {
    if (a.numCols != b.numRows)
      throw new Error(`Matrix multiplication requires a.numCols == b.numRows; got matrices of dimensions [${a.numRows}*${a.numCols}] and [${b.numRows}*${b.numCols}]`);

    const result = new Matrix(a.numRows, b.numCols);
    for (let r = 0; r < result.numRows; r++) {
      for (let c = 0; c < result.numCols; c++) {
        for (let i = 0; i < a.numCols; i++) {
          result.set(r, c, Fraction.add(result.get(r, c), Fraction.multiply(a.get(r, i), b.get(i, c))));
        }
      }
    }

    return result;
  }
}

export class Vector extends Matrix {
  constructor(numRows: number) {
    super(numRows, 1);
  }
}
