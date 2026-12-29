import ptable_data from "~/data/ptable.json"
import type { ChemicalElement } from "./types";

function getChemicalSymbolToElementMap() {
  const ptableMap: Map<string, ChemicalElement> = new Map();
  ptable_data.elements.forEach((element, i) => ptableMap.set(
    element.symbol,
    {
      ...element,
      atomicNumber: i + 1
    }
  ));
  return ptableMap;
}

export class Formula {
  constructor() {
    if (this.constructor == Formula) {
      throw new Error("Abstract classes can't be instantiated.");
    }
  }

  molarMass(): number {
    throw new Error("Method 'molarMass()' must be implemented");
  }

  toString(): string {
    throw new Error("Method 'toString()' must be implemented");
  }

  count(): Record<string, number> {
    throw new Error("Method 'count()' must be implemented");
  }
};

export class Subformula extends Formula {
  private children: Array<{
    f: Subformula | FormulaElement,
    coeff: number,
  }>;

  constructor(children: Array<{
    f: Subformula | FormulaElement,
    coeff: number,
  }>) {
    super();
    this.children = children;
  }

  molarMass(): number {
    return this.children
      .map(child => child.coeff * child.f.molarMass())
      .reduce((a, b) => a + b, 0);
  }

  toString(): string {
    return this.children
      .map(child => {
        const baseStr = (child.f instanceof Subformula) ? `(${child.f.toString()})` : child.f.toString();
        const coeffStr = (child.coeff == 1) ? "" : `_${child.coeff}`;
        return `${baseStr}${coeffStr}`;
      })
      .join("");
  }

  count(): Record<string, number> {
    const counts = new Map<string, number>();
    this.children.forEach(({f, coeff}) => {
      const childCounts = f.count();
      Object.entries(childCounts).forEach(([k, v]) => {
        counts.set(k, (counts.get(k) || 0) + coeff * v)
      });
    });
    return Object.fromEntries(counts);
  }
};

export class FormulaElement extends Formula {
  static ptableMap = getChemicalSymbolToElementMap();
  private elementSymbol: string;

  constructor(elementSymbol: string) {
    super();
    this.elementSymbol = elementSymbol;
    if (!FormulaElement.ptableMap.get(this.elementSymbol)) {
      throw new Error(`There is no element with symbol '${this.elementSymbol}'`);
    }
  }

  molarMass(): number {
    return FormulaElement.ptableMap.get(this.elementSymbol)!.atomicMass;
  }

  toString(): string {
    return this.elementSymbol;
  }

  count(): Record<string, number> {
    return { [this.elementSymbol]: 1 };
  }
}