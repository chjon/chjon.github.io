import ptable_data from "../data/ptable.json"
import "../css/chemicalculator.css"
import { useState } from "react";
import { Fraction } from "../src/fraction";
import { Fractions, Matrix, Vector } from "../src/matrix";
import { lcm } from "../src/math";

interface ChemicalElement {
  name: string;
  symbol: string;
  atomicNumber: number;
  atomicMass: number;
  period: number;
  group: number | null;
};

function PeriodicTable() {
  function toElementDisplay(element: ChemicalElement) {
    return <div className="elementDisplay" key={element.name}>
      <p className="elementAtomicNumber">{element.atomicNumber}</p>
      <p className="elementSymbol">{element.symbol}</p>
      <p className="elementName">{element.name}</p>
    </div>;
  }

  const elements = ptable_data.elements as Array<ChemicalElement>;
  const ptableRows: Array<Array<ChemicalElement>> = [];
  let currRow = 0;
  for (let i = 0; i < elements.length; ++i) {
    const period = elements[i].period;
    if (period > currRow) {
      ++currRow;
      ptableRows.push([]);
    }

    ptableRows[currRow - 1].push({
      ...elements[i],
      atomicNumber: i + 1,
    });
  }
  
  const ptableDisplay = ptableRows.map((ptableRow, i) => {
    const breakpoint = Math.min(2, ptableRow.length - 1);
    return <div className="ptableRow" key={`ptableRow_${i}`}>
      <div className="wrapper">{ptableRow.slice(0,breakpoint).map(e => toElementDisplay(e))}</div>
      <div className="wrapper">{ptableRow.slice(breakpoint).map(e => toElementDisplay(e))}</div>
    </div>
  });

  return (
    <div className="ptable">
      {ptableDisplay}
    </div>
  );
}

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

const ptableMap = getChemicalSymbolToElementMap();

class Formula {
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

class Subformula extends Formula {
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

class FormulaElement extends Formula {
  private elementSymbol: string;

  constructor(elementSymbol: string) {
    super();
    this.elementSymbol = elementSymbol;
    if (!ptableMap.get(this.elementSymbol)) {
      throw new Error(`There is no element with symbol '${this.elementSymbol}'`);
    }
  }

  molarMass(): number {
    return ptableMap.get(this.elementSymbol)!.atomicMass;
  }

  toString(): string {
    return this.elementSymbol;
  }

  count(): Record<string, number> {
    return { [this.elementSymbol]: 1 };
  }
}

type ParserState = "NewExpression" | "ReadingSymbol" | "ReadingCoeff" | "TryReadingCoeff";

function stringToFormula(formulaString: string): Formula {
  const lexerStack: Array<Array<{
    f: Subformula | FormulaElement,
    coeff: number,
  }>> = [];

  let i = 0, coeff = 0, symbol = "";
  let parserState: ParserState = "NewExpression";
  let tmp: Subformula | FormulaElement | null = null;
  let children: Array<{
    f: Subformula | FormulaElement,
    coeff: number,
  }> = [];

  function commitTmp() {
    if (tmp == null) throw new Error(`Cannot commit null formula`);
    if (coeff == 0) throw new Error(`Coefficient must be non-zero`);
    children.push({
      f: tmp,
      coeff: coeff,
    });
    tmp = null;
    symbol = "";
    coeff = 0;
  }

  while (i < formulaString.length) {
    const char = formulaString.charAt(i);
    const charCode = formulaString.charCodeAt(i);
    switch (parserState) {
      case "NewExpression":
        if ('A'.charCodeAt(0) <= charCode && charCode <= 'Z'.charCodeAt(0)) {
          parserState = "ReadingSymbol";
        } else if (char == '(') {
          lexerStack.push(children);
          children = [];
          ++i;
        } else if (char == ')' && lexerStack.length > 0) {
          if (children.length == 0) {
            throw new Error(`Got unexpected token '${char}' at index ${i}`);
          } else if (children.length == 1 && children[0].coeff == 1) {
            tmp = children[0].f;
          } else {
            tmp = new Subformula(children);
          }
          children = lexerStack.pop()!;
          ++i;
          parserState = "TryReadingCoeff";
        } else {
          throw new Error(`Got unexpected token '${char}' at index ${i}`);
        }
        break;
      case "ReadingSymbol":
        if ('A'.charCodeAt(0) <= charCode && charCode <= 'Z'.charCodeAt(0)) {
          if (symbol.length == 0) {
            symbol = char;
          } else {
            tmp = new FormulaElement(symbol);
            coeff = 1;
            commitTmp();
            symbol = char;
          }
          ++i;
        } else if ('a'.charCodeAt(0) <= charCode && charCode <= 'z'.charCodeAt(0)) {
          symbol += char;
          ++i;
        } else if ('0'.charCodeAt(0) <= charCode && charCode <= '9'.charCodeAt(0)) {
          tmp = new FormulaElement(symbol);
          parserState = "ReadingCoeff";
        } else if (char == '_') {
          ++i;
          tmp = new FormulaElement(symbol);
          parserState = "ReadingCoeff";
        } else {
          tmp = new FormulaElement(symbol);
          coeff = 1;
          commitTmp();
          parserState = "NewExpression";
        }
        break;
      case "ReadingCoeff":
        if ('0'.charCodeAt(0) <= charCode && charCode <= '9'.charCodeAt(0)) {
          coeff = coeff * 10 + charCode - '0'.charCodeAt(0);
          ++i;
        } else if (coeff > 0) {
          commitTmp();
          parserState = "NewExpression";
        } else {
          throw new Error(`Got unexpected token '${formulaString[i]}' at index ${i}`);
        }
        break;
      case "TryReadingCoeff":
        if ('0'.charCodeAt(0) <= charCode && charCode <= '9'.charCodeAt(0)) {
          parserState = "ReadingCoeff";
        } else if (char == '_') {
          i++;
          parserState = "ReadingCoeff";
        } else {
          coeff = 1;
          commitTmp();
          parserState = "NewExpression";
        }
        break;
    }
  }

  switch (parserState) {
    case "TryReadingCoeff":
      coeff = 1;
      commitTmp();
      break;
    case "ReadingCoeff":
      commitTmp();
      break;
    case "ReadingSymbol":
      coeff = 1;
      tmp = new FormulaElement(symbol);
      commitTmp();
  }

  if (children.length == 1 && children[0].coeff == 1) return children[0].f;
  return new Subformula(children);
}

function MolarMassCalculator() {
  const [inputFormulaString, setInputFormulaString] = useState("");
  const [parsedFormula, setParsedFormula] = useState(null as Formula | null);
  const [parsedFormulaHtml, setParsedFormulaHtml] = useState(null as React.JSX.Element | null);
  const [molarMass, setMolarMass] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const outputs: Array<React.JSX.Element> = [];
  if (parsedFormula == null) {
    outputs.push(
      <p>{errorMessage}</p>
    );
  } else {
    outputs.push(<>
      <div className="formRow">
        <p>Molar mass (</p>
        {parsedFormulaHtml}
        <p>): {molarMass.toLocaleString(undefined, {
          minimumFractionDigits: 3,
          maximumFractionDigits: 3,
        })} g/mol</p>
      </div>
    </>);
  }

  return <>
    <h1>Molar Mass Calculator</h1>
    <div className="formRow">
      <p>Chemical formula: </p>
      <input type="text"
        value={inputFormulaString}
        onChange={(e) => setInputFormulaString(e.target.value)}
        onKeyDown={(e) => {
          if (e.key == "Enter") {
            try {
              const parsedFormula = stringToFormula(inputFormulaString);
              setParsedFormula(parsedFormula);
              setParsedFormulaHtml(<p dangerouslySetInnerHTML={{__html:
                parsedFormula.toString().replaceAll(/_(\d+)/g, "<sub>$1</sub>")
              }} />);
              setMolarMass(parsedFormula.molarMass());
            } catch (err) {
              setParsedFormula(null);
              setErrorMessage(`Error while parsing formula: ${err}`);
            }
          }
        }}
      />
    </div>
    {outputs}
  </>
}

function CoefficientDisplay(
  {
    coefficient,
    isCoefficientFree,
    incrementCoefficient,
    decrementCoefficient,
  }: {
    coefficient: Fraction | null,
    isCoefficientFree: boolean,
    incrementCoefficient: () => void,
    decrementCoefficient: () => void,
  }
) {
  if (coefficient == null) return <></>; 

  function CoefficientButtonBar() {
    return <div className="flex-col">
      <button
        className="coeffButton"
        onClick={incrementCoefficient}
      >+</button>
      <button
        className="coeffButton"
        onClick={decrementCoefficient}
      >-</button>
    </div>;
  }

  function FractionDisplay({ fraction }: { fraction: Fraction }) {
    if (fraction.denominator == 1n) {
      return <div className="fractionDisplay">
        {fraction.sign < 0 ? <hr className="sign"/> : <p className="sign"/>}
        <p>{fraction.numerator}</p>
      </div>
    }

    return <div className="fractionDisplay">
      {fraction.sign < 0 ? <hr className="sign"/> : <p className="sign"/>}
      <div className="fraction">
        <p>{fraction.numerator}</p>
        <hr/>
        <p>{fraction.denominator}</p>
      </div>
    </div>
  }

  return <div className="coefficientDisplay">
    <FractionDisplay fraction={coefficient}/>
    {isCoefficientFree ? <CoefficientButtonBar /> : <></>}
  </div>
}

function ReactionStep(
  {
    reactants,
    coefficients,
    setReactants,
    freeReactantCoeffsMask,
    invalidateCoefficients,
    incrementFreeReactantCoeffs,
  }: {
    reactants: Array<Formula | null>,
    coefficients: Array<Fraction>,
    setReactants: React.Dispatch<React.SetStateAction<Array<Formula | null>>>,
    freeReactantCoeffsMask: Array<boolean>,
    invalidateCoefficients: () => void,
    incrementFreeReactantCoeffs: (index: number, delta: number) => void,
  }
) {
  function AddReactantButton({ index }: { index: number }) {
    return <button
      className="buttonAddReactant"
      onClick={() => {
        setReactantStrs(reactantStrs.slice(0, index).concat([""]).concat(reactantStrs.slice(index)));
        setReactants(reactants.slice(0, index).concat([null]).concat(reactants.slice(index)));
        invalidateCoefficients();
      }}
    >+</button>
  }

  function RemoveReactantButton({ index }: {index: number}) {
    return <button
      className="buttonRemoveReactant"
      onClick={() => {
        setReactantStrs(reactantStrs.slice(0, index).concat(reactantStrs.slice(index + 1)));
        setReactants(reactants.slice(0, index).concat(reactants.slice(index + 1)));
        invalidateCoefficients();
      }}
    >X</button>
  }

  const [reactantStrs, setReactantStrs] = useState([] as Array<string>);
  return <div className="reactionStep">
    <AddReactantButton index={0}/>
    {
      reactants.map((reactant, i) => {
        const updateReactant = (newFormulaStr: string) => {
          let parsedFormula: Formula | null = null;
          try {
            parsedFormula = stringToFormula(newFormulaStr);
          } catch (err) {
            console.log(`Could not parse ${newFormulaStr}`);
          }
          setReactants(reactants.slice(0, i).concat([parsedFormula]).concat(reactants.slice(i + 1)));
          invalidateCoefficients();
        };

        return <>
          <div className="formulaIO">
            <div className="displayBar">
              <CoefficientDisplay
                coefficient={coefficients[i] || null}
                isCoefficientFree={freeReactantCoeffsMask[i]}
                incrementCoefficient={() => incrementFreeReactantCoeffs(i, +1)}
                decrementCoefficient={() => incrementFreeReactantCoeffs(i, -1)}
              />
              {
                reactant
                  ? <p className="formulaDisplay" dangerouslySetInnerHTML={{__html:
                    reactant.toString().replaceAll(/_(\d+)/g, "<sub>$1</sub>")
                  }}/>
                  : <p>Err</p>
              }
            </div>
            
            <div className="inputBar">
              <input type="text"
                value={reactantStrs[i]}
                onChange={(e) => {
                  setReactantStrs(reactantStrs.slice(0, i).concat([e.target.value]).concat(reactantStrs.slice(i + 1)));
                }}
                onKeyDown={(e) => {
                  if (e.key == "Enter")
                    updateReactant(reactantStrs[i]);
                }}
                onBlur={(e) => updateReactant(reactantStrs[i])}
              />

              <RemoveReactantButton index={i}/>
            </div>
          </div>
          
          <AddReactantButton index={i + 1}/>
        </>
      })
    }
  </div>
}

function setDifference<T>(a: Set<T>, b: Set<T>): Set<T> {
  const diff = new Set(a);
  b.forEach(e => diff.delete(e));
  return diff;
}

function balance(
  reactants: Array<Formula>,
  products: Array<Formula>,
): {
  inverse: Matrix,
  free: Vector,
} | null {
  // Get the number of each element in each reactant / product
  const reactantCounts = reactants.map(f => f.count());
  const productCounts = products.map(f => f.count());

  // Ensure that each element appears in both the reactants and products
  const reactantElements = new Set<string>();
  const productElements = new Set<string>();
  reactantCounts.forEach(counts => Object.entries(counts).forEach(([k]) => reactantElements.add(k)));
  productCounts.forEach(counts => Object.entries(counts).forEach(([k]) => productElements.add(k)));
  
  const reactantsMinusProducts = setDifference(reactantElements, productElements);
  if (reactantsMinusProducts.size > 0)
    throw new Error(`Cannot balance - the following reactant element(s) do not appear in the products: ${Array.from(reactantsMinusProducts)}`);

  const productsMinusReactants = setDifference(productElements, reactantElements);
  if (productsMinusReactants.size > 0)
    throw new Error(`Cannot balance - the following product element(s) do not appear in the reactants: ${Array.from(productsMinusReactants)}`);

  // Build (flattened) matrix
  // One row for each element
  // One column for each reactant / product
  const matrix: Matrix = new Matrix(reactantElements.size, reactants.length + products.length, "LAZY");
  reactantElements.forEach(e => {
    reactantCounts.forEach(counts => matrix.data.push(new Fraction(BigInt(+counts[e] || 0), 1n)));
    productCounts.forEach(counts => matrix.data.push(new Fraction(BigInt(-counts[e] || 0), 1n)));
  });

  // Invert matrix
  const invResult = Matrix.invert(matrix);
  return invResult;
}

function ReactionBalancer() {
  const [inverse, setInverse] = useState(null as Matrix | null);
  const [freeVars, setFreeVars] = useState([] as Array<number>);
  const [freeVarMask, setFreeVarMask] = useState([] as Array<boolean>);
  const [reactants, setReactants] = useState([] as Array<Formula | null>);
  const [products, setProducts] = useState([] as Array<Formula | null>);

  let coeffs: Array<Fraction> = [];
  if (inverse && freeVars) {
    const freeVarVec = new Vector(reactants.length + products.length);
    freeVarVec.data = freeVars.map(n => new Fraction(BigInt(n), 1n));
    coeffs = Matrix.multiply(inverse, freeVarVec).data;
  }

  return <>
    <h1>Reaction Balancer</h1>
    <p>Reactants: </p>
    <ReactionStep
      reactants={reactants}
      coefficients={coeffs.slice(0, reactants.length)}
      setReactants={setReactants}
      freeReactantCoeffsMask={freeVarMask.slice(0, reactants.length)}
      invalidateCoefficients={() => {
        setInverse(null);
        setFreeVarMask([]);
      }}
      incrementFreeReactantCoeffs={(index: number, delta: number) => {
        const i = index;
        setFreeVars(freeVars.slice(0, i).concat([freeVars[i] + delta]).concat(freeVars.slice(i + 1)));
      }}
    />
    <p>Products: </p>
    <ReactionStep
      reactants={products}
      coefficients={coeffs.slice(reactants.length)}
      setReactants={setProducts}
      freeReactantCoeffsMask={freeVarMask.slice(reactants.length)}
      invalidateCoefficients={() => {
        setInverse(null);
        setFreeVarMask([]);
      }}
      incrementFreeReactantCoeffs={(index: number, delta: number) => {
        const i = index + reactants.length;
        setFreeVars(freeVars.slice(0, i).concat([freeVars[i] + delta]).concat(freeVars.slice(i + 1)));
      }}
    />

    <button
      onClick={(e) => {
        // Ensure all reactants and products are defined
        reactants.forEach(f => { if (!f) throw new Error("Cannot balance undefined reactant") });
        products.forEach(f => { if (!f) throw new Error("Cannot balance undefined product") });
        const result = balance(reactants as Array<Formula>, products as Array<Formula>);
        if (result == null) {
          console.error("Failed to invert matrix");
          return null;
        }

        // Decode results, choosing a small integer solution as default
        const { inverse, free } = result;
        for (let i = 0; i < free.numRows; i++) {
          if (Fraction.equals(free.data[i], Fractions.ZERO)) continue;
          let denominatorLCM = 1n;
          for (let j = 0; j < inverse.numRows; j++) 
            denominatorLCM = lcm(denominatorLCM, inverse.get(j, i).denominator);
          free.set(i, 0, new Fraction(denominatorLCM, 1n));
        }

        setInverse(inverse);
        setFreeVars(free.data.map(f => Number(f.numerator))); // At this point, all denominators should be 1
        setFreeVarMask(free.data.map(f => f != Fractions.ZERO));
      }}
    >Balance</button>
  </>
}

export default function Chemicalculator() {
  return <>
    <PeriodicTable />
    <MolarMassCalculator />
    <ReactionBalancer />
  </>
}