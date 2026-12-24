import ptable_data from "../data/ptable.json"
import "../css/chemicalculator.css"
import { useState } from "react";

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

function ReactionStep(
  {
    reactants,
    setReactants,
  }: {
    reactants: Array<Formula | null>,
    setReactants: React.Dispatch<React.SetStateAction<Array<Formula | null>>>,
  }
) {
  const [reactantStrs, setReactantStrs] = useState([] as Array<string>);
  return <div className="reactionStep">
    <button
      className="buttonAddReactant"
      onClick={() => {
        setReactantStrs(["", ...reactantStrs]);
        setReactants([null, ...reactants]);
      }}
    >+</button>
    {
      reactants.map((reactant, i) => {
        const updateReactant = (newFormulaStr: string) => {
          let parsedFormula: Formula | null = null;
          try {
            parsedFormula = stringToFormula(newFormulaStr);
            console.log(parsedFormula);
          } catch (err) {
            console.log(`Could not parse ${newFormulaStr}`);
          }
          setReactants(reactants.slice(0, i).concat([parsedFormula]).concat(reactants.slice(i + 1)));
        };

        return <>
          <div className="formulaIO">
            <div className="formulaDisplay">{
              reactant
                ? <p dangerouslySetInnerHTML={{__html:
                  reactant.toString().replaceAll(/_(\d+)/g, "<sub>$1</sub>")
                }}/>
                : <p>Err</p>
            }</div>
            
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

            <button
              className="buttonRemoveReactant"
              onClick={() => {
                setReactantStrs(reactantStrs.slice(0, i).concat(reactantStrs.slice(i + 1)))
                setReactants(reactants.slice(0, i).concat(reactants.slice(i + 1)))
              }}
            >-</button>
          </div>
            
          <button
            className="buttonAddReactant"
            onClick={() => {
              setReactantStrs(reactantStrs.slice(0, i + 1).concat([""]).concat(reactantStrs.slice(i + 1)));
              setReactants(reactants.slice(0, i + 1).concat([null]).concat(reactants.slice(i + 1)));
            }}
          >+</button>
        </>
      })
    }
  </div>
}

function ReactionBalancer() {
  const [reactants, setReactants] = useState([] as Array<Formula | null>);
  const [products, setProducts] = useState([] as Array<Formula | null>);

  return <>
    <h1>Reaction Balancer</h1>
    <p>Reactants: </p>
    <ReactionStep
      reactants={reactants}
      setReactants={setReactants}
    />
    <p>Products: </p>
    <ReactionStep
      reactants={products}
      setReactants={setProducts}
    />
  </>
}

export default function Chemicalculator() {
  return <>
    <PeriodicTable />
    <MolarMassCalculator />
    <ReactionBalancer />
  </>
}