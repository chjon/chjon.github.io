import { useState } from "react";
import type { Formula } from "../formula";
import { FormulaParser } from "../parser";
import { Fraction } from "~/src/math/fraction";
import { Fractions, Matrix, Vector } from "~/src/math/matrix";
import { lcm } from "~/src/math/number_theory";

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
            parsedFormula = FormulaParser.parse(newFormulaStr);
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

export default function ReactionBalancer() {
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