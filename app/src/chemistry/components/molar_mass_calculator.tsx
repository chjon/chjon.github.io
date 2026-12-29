import { useState } from "react";
import { FormulaParser } from "../parser";
import type { Formula } from "../formula";

export default function MolarMassCalculator() {
  const [inputFormulaString, setInputFormulaString] = useState("");
  const [parsedFormula, setParsedFormula] = useState(null as Formula | null);
  const [parsedFormulaHtml, setParsedFormulaHtml] = useState(null as React.JSX.Element | null);
  const [molarMass, setMolarMass] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  function MolarMassResult() {
    if (parsedFormula == null) {
      return <p>{errorMessage}</p>
    } else {
      return <div className="formRow">
        <p>Molar mass (</p>
        {parsedFormulaHtml}
        <p>): {molarMass.toLocaleString(undefined, {
          minimumFractionDigits: 3,
          maximumFractionDigits: 3,
        })} g/mol</p>
      </div>
    }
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
              const parsedFormula = FormulaParser.parse(inputFormulaString);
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
    <MolarMassResult />
  </>
}