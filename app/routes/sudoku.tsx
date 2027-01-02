import type React from "react";
import "../css/sudoku.css"
import { useCallback, useEffect, useState } from "react";

type Dimensions = {
  rows: number;
  cols: number;
}

class SudokuData {
  n: number;
  boxDims: { rows: number, cols: number };
  values: Array<number>;
  candidates: Array<boolean>;
  locked: Array<boolean>;

  constructor(
    boxDims: { rows: number, cols: number },
    values: Array<number>,
    candidates: Array<boolean>,
    locked: Array<boolean>,
  ) {
    this.boxDims = boxDims;
    this.n = this.boxDims.rows * this.boxDims.cols;
    this.values = values;
    this.candidates = candidates;
    this.locked = locked;

    const numValues = this.n * this.n;
    if (values.length != numValues)
      throw new Error(`Expected ${numValues} values; got ${values.length}`);
    if (locked.length != numValues)
      throw new Error(`Expected ${numValues} lock values; got ${locked.length}`);

    const numCandidates = numValues * this.n;
    if (candidates.length != numCandidates)
      throw new Error(`Expected ${numCandidates} candidates; got ${candidates.length}`);
  }

  getCellInfo(
    r: number, c: number
  ): {
    value: number,
    candidates: Array<boolean>,
    locked: boolean,
  } {
    const i = r * this.n + c;
    const ci = (r * this.n + c) * this.n;
    return {
      value: this.values[i],
      candidates: this.candidates.slice(ci, ci + this.n),
      locked: this.locked[i],
    };
  }
}

function SudokuCellCandidateDisplay({
  boxDims,
  candidates,
  highlightCandidateNumber,
  baseIndex,
  hintIndices,
}: {
  boxDims: Dimensions,
  candidates: Array<boolean>,
  highlightCandidateNumber: number,
  baseIndex: number,
  hintIndices: Set<number>,
}) {
  const subcellRows: Array<React.JSX.Element> = [];
  for (let r = 0; r < boxDims.rows; r++) {
    const subcellRow: Array<React.JSX.Element> = [];
    for (let c = 0; c < boxDims.cols; c++) {
      const i = r * boxDims.cols + c;
      const classNames: Array<string> = ["subcell"];
      if (candidates[i] && i + 1 == highlightCandidateNumber)
        classNames.push("selected");
      if (hintIndices.has(baseIndex + i))
        classNames.push("hint");

      subcellRow.push(
        <div
          className={classNames.join(" ")}
          key={`subcell-${r}-${c}`}
        >
          <p>{candidates[i] ? i + 1 : null}</p>
        </div>
      )
    }
    subcellRows.push(
      <div
        className="subcell-row"
        key={`subcell-row-${r}`}
      >{subcellRow}</div>
    );
  }
  return subcellRows;
}

function SudokuDisplay(
  {
    sudoku,
    showCandidates,
    highlightNumber,
    highlightCandidates,
    highlightRow,
    highlightCol,
    highlightBox,
    selectedIndex,
    errorIndices,
    hint,
    onClick,
  }: {
    sudoku: SudokuData,
    showCandidates: boolean,
    highlightNumber: number,
    highlightCandidates: boolean,
    highlightRow: boolean,
    highlightCol: boolean,
    highlightBox: boolean,
    selectedIndex: number,
    errorIndices: Set<number>,
    hint: Array<number>,
    onClick: (r: number, c: number) => void
  }
) {
  const boxDims = sudoku.boxDims;
  const selectedRow = Math.floor(selectedIndex / sudoku.n);
  const selectedCol = selectedIndex % sudoku.n;
  const selectedSubX = Math.floor(selectedCol / boxDims.cols);
  const selectedSubY = Math.floor(selectedRow / boxDims.rows);
  const hintIndices = new Set(hint);

  const boxRows: Array<React.JSX.Element> = [];
  for (let subY = 0; subY < boxDims.cols; subY++) {
    const boxes: Array<React.JSX.Element> = [];
    for (let subX = 0; subX < boxDims.rows; subX++) {
      const cellRows: Array<React.JSX.Element> = [];
      for (let boxY = 0; boxY < boxDims.rows; boxY++) {
        const cells: Array<React.JSX.Element> = [];
        for (let boxX = 0; boxX < boxDims.cols; boxX++) {
          const r = subY * sudoku.boxDims.rows + boxY;
          const c = subX * sudoku.boxDims.cols + boxX;
          const i = r * sudoku.n + c;
          const cellInfo = sudoku.getCellInfo(r, c);

          const classNames = [
            "cell",
            cellInfo.value ? "known" : "unknown"
          ];

          if (errorIndices.has(i)) classNames.push("error");
          // if (hintIndices.has(i)) classNames.push("hint");
          if (i == selectedIndex) classNames.push("selected");
          if (
            highlightNumber && cellInfo.value == highlightNumber ||
            highlightRow && r == selectedRow ||
            highlightCol && c == selectedCol ||
            highlightBox && subX == selectedSubX && subY == selectedSubY 
          ) classNames.push("highlighted");
          if (cellInfo.locked) classNames.push("locked");

          cells.push(
            <div
              className={classNames.join(" ")}
              key={`cell-${i}`}
              onClick={() => onClick(r, c)}
            >{
              cellInfo.value
                ? <p>{cellInfo.value}</p>
                : showCandidates
                  ? <SudokuCellCandidateDisplay
                    boxDims={boxDims}
                    candidates={cellInfo.candidates}
                    highlightCandidateNumber={highlightCandidates ? highlightNumber : 0}
                    baseIndex={i * sudoku.n}
                    hintIndices={hintIndices}
                  />
                  : null
            }
            </div>
          );
        }
        cellRows.push(
          <div
            className="cell-row"
            key={`cell-row-${boxY}`}
          >{cells}</div>
        );
      }
      boxes.push(
        <div
          className="box"
          key={`box-${subY * boxDims.cols + subX}`}
        >{cellRows}</div>
      );
    }
    boxRows.push(
      <div
        className="box-row"
        key={`box-row-${subY}`}
      >{boxes}</div>);
  }
  return <div className="grid">{boxRows}</div>
}

function NumberBar({
  n,
  selectedIndex,
  onClick
}: {
  n: number,
  selectedIndex: number
  onClick: (i: number) => void
}) {
  const cells: Array<React.JSX.Element> = [];
  for (let i = 0; i < n; i++) {
    cells.push(
      <div
        className={`cell ${i == selectedIndex ? "selected" : "unselected"}`}
        key={`number-bar-${i}`}
        onClick={() => onClick(i)}
      >
        <p>{i + 1}</p>
      </div>
    );
  }
  return <div className="numberBar">{cells}</div>
}

function initializeValuesForBoxDimensions<T>(dims: Dimensions, initialValue: T): Array<T> {
  const n = dims.rows * dims.cols;
  return new Array(n * n).fill(initialValue);
}

function initializeCandidatesForBoxDimensions(dims: Dimensions): Array<boolean> {
  const n = dims.rows * dims.cols;
  return new Array(n * n * n).fill(true);
}

function LabelledCheckbox({
  label,
  value,
  setValue,
}: {
  label: string,
  value: boolean,
  setValue: (v: boolean) => void
}) {
  return <div className="form-row">
    <label>{label}</label>
    <p
      className={`checkbox ${value ? "selected" : "unselected"}`}
      onClick={(e) => setValue(!value)}
    >{value ? "✔" : "✗"}</p>
  </div>
}

/**
 * Map Sudoku to SAT
 * @param sudoku 
 * @param validationOptions 
 */
function sudokuBySAT(
  sudoku: SudokuData,
  validationOptions: {
    validateRows: boolean,
    validateCols: boolean,
    validateBoxes: boolean,
    trustCandidates: boolean,
  },
  hintOptions: {
    doPropagation: boolean,
    maxSearchDepth: number,
    maxPropagationDepth: number | null,
  }
): {
  errorIndices: Set<number>,
  candidates: Array<boolean>,
  suggestionIndices: Array<Array<number>>,
} {
  // Variable mapping
  const cellToVar = (r: number, c: number, v: number) => {
    return ((r * sudoku.n) + c) * sudoku.n + v + 1;
  };

  // Encode Sudoku as SAT
  const clauses: Array<Array<number>> = [];

  // Each cell must contain exactly one number
  for (let r = 0; r < sudoku.n; r++) {
    for (let c = 0; c < sudoku.n; c++) {
      // Each cell must contain a number
      const clause: Array<number> = [];
      for (let v = 0; v < sudoku.n; v++)
        clause.push(cellToVar(r, c, v));
      clauses.push(clause);
      
      // Cells cannot contain more than one number
      for (let v1 = 0; v1 < sudoku.n; v1++) {
        for (let v2 = v1 + 1; v2 < sudoku.n; v2++) {
          clauses.push([-cellToVar(r, c, v1), -cellToVar(r, c, v2)]);
        }
      }
    }
  }

  if (validationOptions.validateRows) {
    // Each number must appear somewhere in each row
    for (let r = 0; r < sudoku.n; r++) {
      for (let v = 0; v < sudoku.n; v++) {
        const clause: Array<number> = [];
        for (let c = 0; c < sudoku.n; c++)
          clause.push(cellToVar(r, c, v));
        clauses.push(clause);
      }
    }

    // Rows cannot contain more than one of the same number
    for (let r = 0; r < sudoku.n; r++) {
      for (let v = 0; v < sudoku.n; v++) {
        for (let c1 = 0; c1 < sudoku.n; c1++) {
          for (let c2 = c1 + 1; c2 < sudoku.n; c2++) {
            clauses.push([-cellToVar(r, c1, v), -cellToVar(r, c2, v)]);
          }
        }
      }
    }
  }

  if (validationOptions.validateCols) {
    // Each number must appear somewhere in each column
    for (let c = 0; c < sudoku.n; c++) {
      for (let v = 0; v < sudoku.n; v++) {
        const clause: Array<number> = [];
        for (let r = 0; r < sudoku.n; r++)
          clause.push(cellToVar(r, c, v));
        clauses.push(clause);
      }
    }

    // Columns cannot contain more than one of the same number
    for (let c = 0; c < sudoku.n; c++) {
      for (let v = 0; v < sudoku.n; v++) {
        for (let r1 = 0; r1 < sudoku.n; r1++) {
          for (let r2 = r1 + 1; r2 < sudoku.n; r2++) {
            clauses.push([-cellToVar(r1, c, v), -cellToVar(r2, c, v)]);
          }
        }
      }
    }
  }

  if (validationOptions.validateBoxes) {
    // Each number must appear somewhere in each box
    for (let subY = 0; subY < sudoku.boxDims.cols; subY++) {
      for (let subX = 0; subX < sudoku.boxDims.rows; subX++) {
        for (let v = 0; v < sudoku.n; v++) {
          const clause: Array<number> = [];
          for (let i = 0; i < sudoku.n; i++) {
            const r = subY * sudoku.boxDims.rows + Math.floor(i / sudoku.boxDims.cols);
            const c = subX * sudoku.boxDims.cols + i % sudoku.boxDims.cols;
            clause.push(cellToVar(r, c, v));
          }
          clauses.push(clause);
        }
      }
    }

    // Boxes cannot contain more than one of the same number
    for (let subY = 0; subY < sudoku.boxDims.cols; subY++) {
      for (let subX = 0; subX < sudoku.boxDims.rows; subX++) {
        for (let v = 0; v < sudoku.n; v++) {
          for (let i1 = 0; i1 < sudoku.n; i1++) {
            const r1 = subY * sudoku.boxDims.rows + Math.floor(i1 / sudoku.boxDims.cols);
            const c1 = subX * sudoku.boxDims.cols + i1 % sudoku.boxDims.cols;
            for (let i2 = i1 + 1; i2 < sudoku.n; i2++) {
              const r2 = subY * sudoku.boxDims.rows + Math.floor(i2 / sudoku.boxDims.cols);
              const c2 = subX * sudoku.boxDims.cols + i2 % sudoku.boxDims.cols;
              clauses.push([-cellToVar(r1, c1, v), -cellToVar(r2, c2, v)]);
            }
          }
        }
      }
    }
  }

  // Add clauses for existing assignment
  for (let r = 0; r < sudoku.n; r++) {
    for (let c = 0; c < sudoku.n; c++) {
      const i = r * sudoku.n + c;
      for (let v = 0; v < sudoku.n; v++) {
        const ci = i * sudoku.n + v;
        if (sudoku.values[i]) {
          clauses.push([((sudoku.values[i] - 1 == v) ? +1 : -1) * cellToVar(r, c, v)]);
        } else if (validationOptions.trustCandidates && !sudoku.candidates[ci]) {
          clauses.push([-cellToVar(r, c, v)]);
        }
      }
    }
  }

  const errorIndices = new Set<number>();
  const suggestionIndices = new Set<string>(); // Encode Array<number> as string so that hashing works

  const assignment = new Array<boolean | null>(sudoku.n * sudoku.n * sudoku.n).fill(null);
  const decisionLevels = new Array<number | null>(sudoku.n * sudoku.n * sudoku.n).fill(null);
  const reason = new Array<number | null>(sudoku.n * sudoku.n * sudoku.n).fill(null);
  const trace: Array<number> = [];
  const decisionIndices: Array<number> = []; // Indices in `trace` that are decision variables
  function assign(l: number, reasonClause: number | null) {
    const x = Math.abs(l) - 1;
    assignment[x] = l > 0;

    if (reasonClause == null) {
      decisionIndices.push(trace.length);
    } else {
      reason[x] = reasonClause;
    }

    decisionLevels[x] = decisionIndices.length;
    trace.push(l);
  }

  // Assign variables based on unit clauses
  function propagateUnitClauses(): number | null {
    let propagating = true;
    while (propagating) {
      propagating = false;
      for (let ci = 0; ci < clauses.length; ci++) {
        const clause = clauses[ci];
        if (clause.length > 1) continue;

        const l = clause[0];
        const x = Math.abs(l) - 1;
        if (assignment[x] == null) {
          assign(l, ci);
          propagating = true;
        } else if (assignment[x] != l > 0) { // Check whether clause is falsified
          return ci;
        }
      }
    }

    return null;
  }

  // Propagate assignments
  // Return the index of the conflict clause
  function propagate(maxPropDepth: number): number | null {
    let propagating = true;
    let propDepth = 0;
    while (propagating && propDepth < maxPropDepth) {
      propagating = false;
      propDepth++;
      for (let ci = 0; ci < clauses.length; ci++) {
        const clause = clauses[ci];
        // Two-watched literal scheme - try to move two unassigned or satisfied literals to the front
        for (let i = 0; i < Math.min(2, clause.length); i++) {
          const xi = Math.abs(clause[i]) - 1;
          if (assignment[xi] == null || assignment[xi] == clause[i] > 0)
            continue;
          for (let j = i + 1; j < clause.length; j++) {
            const xj = Math.abs(clause[j]) - 1;
            if (assignment[xj] == null || assignment[xj] == clause[j] > 0) {
              const tmp = clause[i];
              clause[i] = clause[j];
              clause[j] = tmp;
              break;
            }
          }
        }
  
        // Check whether exactly one literal is unassigned
        if (clause.length == 1) {
          const l = clause[0];
          const x = Math.abs(l) - 1;
          if (assignment[x] == null) {
            assign(l, ci);
            propagating = true;
          } else if (assignment[x] != l > 0) { // Check whether clause is falsified
            return ci;
          }
        } else {
          const l1 = clause[0];
          const x1 = Math.abs(l1) - 1;
          if (assignment[x1] != null) {
            if (assignment[x1] == l1 > 0) // Check whether clause is satisfied
              continue;
            else if (assignment[x1] != l1 > 0) // Check whether clause is falsified
              return ci;
          }
  
          const l2 = clause[1];
          const x2 = Math.abs(l2) - 1;
          if (assignment[x2] == null || assignment[x2] == l2 > 0)
            continue;

          assign(l1, ci);
          propagating = true;
        }
      }
    }

    return null;
  }

  // Determine initial assignment
  propagateUnitClauses();
  
  // At depth 0, just propagate
  const initialTraceLength = trace.length;
  const maxPropDepth = hintOptions.maxPropagationDepth == null
    ? sudoku.candidates.length
    : hintOptions.maxPropagationDepth;
  propagate(maxPropDepth);

  if (!hintOptions.doPropagation) {
    for (let i = initialTraceLength; i < trace.length; i++) {
      const x = Math.abs(trace[i]) - 1;
      suggestionIndices.add(JSON.stringify([x]));
      assignment[x] = null;
      reason[x] = null;
    }
    trace.splice(initialTraceLength);
  }

  // Treat all depths > 0 as depth 1
  if (hintOptions.maxSearchDepth > 0) {
    for (let i = 0; i < assignment.length; i++) {
      if (assignment[i] != null) continue;

      // Try assigning to true
      assign(i + 1, null);
      const conflictClauseIndex = propagate(maxPropDepth);

      if (conflictClauseIndex != null) {
        // Walk along conflict graph to build hint
        const conflictReasons = new Set([conflictClauseIndex]);
        const workList = [conflictClauseIndex];
        const suggestion = new Set<number>();
        while (workList.length > 0) {
          const ci = workList.pop();
          const conflictClause = clauses[ci!];
          conflictClause
            .map(l => Math.abs(l) - 1)
            .forEach(x => {
              if (decisionLevels[x] != decisionIndices.length) return;
              
              suggestion.add(x);

              const rci = reason[x];
              if (rci != null && !conflictReasons.has(rci)) {
                conflictReasons.add(rci);
                workList.push(rci);
              }
            });
        }

        suggestion.add(i);
        suggestionIndices.add(JSON.stringify(Array.from(suggestion)));
      }

      // Undo assignment
      for (let j = trace.length - 1; j >= initialTraceLength; j--) {
        const x = Math.abs(trace[j]) - 1;
        assignment[x] = null;
        reason[x] = null;
      }
      trace.splice(initialTraceLength);
      decisionIndices.pop();
    }
  }

  // Check for falsified clauses
  clauses.forEach(clause => {
    for (let l of clause) {
      const x = Math.abs(l) - 1;
      if (assignment[x] == null || assignment[x] == (l > 0)) return;
    }

    // If we made it here, every literal in the clause is false
    for (let l of clause) {
      const x = Math.abs(l) - 1;
      errorIndices.add(Math.floor(x / sudoku.n));
    }
  });

  return {
    errorIndices: errorIndices,
    candidates: assignment.map(b => b == null ? true : b),
    suggestionIndices: Array.from(suggestionIndices).map(s => JSON.parse(s) as Array<number>),
  };
}

export default function SudokuPage() {
  // Sudoku data
  const [boxDims, setBoxDims] = useState({ rows: 3, cols: 3 });
  const n = boxDims.rows * boxDims.cols;
  const [values, setValues] = useState(initializeValuesForBoxDimensions(boxDims, 0));
  const [candidates, setCandidates] = useState(initializeCandidatesForBoxDimensions(boxDims));
  const [locked, setLocked] = useState(initializeValuesForBoxDimensions(boxDims, false));
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [errorIndices, setErrorIndices] = useState(new Set<number>());
  const [suggestions, setSuggestions] = useState([] as Array<Array<number>>);
  const [suggestionIndex, setSuggestionIndex] = useState(-1);

  // Settings
  const [currentNumber, setCurrentNumber] = useState(1);
  const [showCandidates, setShowCandidates] = useState(true);
  const [skipCellSelection, setSkipCellSelection] = useState(true);
  const [lockInputs, setLockInputs] = useState(true);
  const [candidateMode, setCandidateMode] = useState(false);
  const [highlightCurrentNumber, setHighlightCurrentNumber] = useState(true);
  const [highlightCandidates, setHighlightCandidates] = useState(false);
  const [highlightCurrentRow, setHighlightCurrentRow] = useState(false);
  const [highlightCurrentCol, setHighlightCurrentCol] = useState(false);
  const [highlightCurrentBox, setHighlightCurrentBox] = useState(false);

  // Solver tools
  const [validateRows, setValidateRows] = useState(true);
  const [validateCols, setValidateCols] = useState(true);
  const [validateBoxes, setValidateBoxes] = useState(true);
  const [maxSearchDepth, setMaxSearchDepth] = useState(0);
  const [maxPropagationDepth, setMaxPropagationDepth] = useState(1);

  // Event handlers
  const tryUpdateCellValue = (i: number, v: number) => {
    if (i < 0) return;

    if (!candidateMode) {
      if (!lockInputs && locked[i])
        return;
      values[i] = values[i] == v ? 0 : v;
      if (lockInputs)
        locked[i] = values[i] != 0;
      
      errorIndices.clear();
      setValues(Array.from(values));
      setLocked(Array.from(locked));
    } else if (v && !values[i]) {
      const ci = i * sudoku.n + (v - 1);
      candidates[ci] = !candidates[ci];
      setCandidates(Array.from(candidates));
    }
  }

  const handleNumberInput = (v: number) => {
    setCurrentNumber(v <= n ? v : 0);
    if (!skipCellSelection) {
      tryUpdateCellValue(selectedIndex, v);
    }
  }

  // Bind key event handlers
  const toggleCandidateMode = () => { setCandidateMode(!candidateMode) }
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    switch (event.code) {
      case "ShiftLeft": toggleCandidateMode(); break;
      case "Numpad0": case "Digit0": handleNumberInput(0); break;
      case "Numpad1": case "Digit1": handleNumberInput(1); break;
      case "Numpad2": case "Digit2": handleNumberInput(2); break;
      case "Numpad3": case "Digit3": handleNumberInput(3); break;
      case "Numpad4": case "Digit4": handleNumberInput(4); break;
      case "Numpad5": case "Digit5": handleNumberInput(5); break;
      case "Numpad6": case "Digit6": handleNumberInput(6); break;
      case "Numpad7": case "Digit7": handleNumberInput(7); break;
      case "Numpad8": case "Digit8": handleNumberInput(8); break;
      case "Numpad9": case "Digit9": handleNumberInput(9); break;
    }
  }, [toggleCandidateMode]);
  const handleKeyUp = useCallback((event: KeyboardEvent) => {
    switch (event.code) {
      case "ShiftLeft":
        toggleCandidateMode(); break;
    }
  }, [toggleCandidateMode]);

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown, false);
    document.addEventListener("keyup", handleKeyUp, false);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, false);
      document.removeEventListener("keyup", handleKeyUp, false);
    };
  }, [handleKeyDown, handleKeyUp]);

  function updateBoxDims(
    dims: Dimensions
  ) {
    setBoxDims(dims);
    setSelectedIndex(-1);
    setValues(initializeValuesForBoxDimensions(dims, 0));
    setCandidates(initializeCandidatesForBoxDimensions(dims));
    setLocked(initializeValuesForBoxDimensions(dims, false));
  }

  const sudoku = new SudokuData(boxDims, values, candidates, locked);
  return <>
    <div className="pane">
      <h1>Sudoku</h1>
      <div>
        <h2>Settings</h2>
        <div className="form-row">
          <label>Box rows:</label>
          <input
            id="numBoxRows"
            type="number"
            aria-label="Okay"
            min={1}
            max={9}
            value={boxDims.rows}
            onChange={(e) => updateBoxDims({
              ...boxDims,
              rows: parseInt(e.target.value)
            })}
          />
        </div>

        <div className="form-row">
          <label>Box columns:</label>
          <input
            id="numBoxCols"
            type="number"
            aria-label="Okay"
            min={1}
            max={9}
            value={boxDims.cols}
            onChange={(e) => updateBoxDims({
              ...boxDims,
              cols: parseInt(e.target.value)
            })}
          />
        </div>

        <LabelledCheckbox label="Lock inputs:" value={lockInputs} setValue={setLockInputs} />
        <LabelledCheckbox label="Number-first input:" value={skipCellSelection} setValue={(b: boolean) => {
          setSkipCellSelection(b);
          setSelectedIndex(-1);
        }} />
        <LabelledCheckbox label="Show candidates:" value={showCandidates} setValue={setShowCandidates} />
        <LabelledCheckbox label="Candidate mode:" value={candidateMode} setValue={setCandidateMode} />
        <LabelledCheckbox label="Highlight selected number:" value={highlightCurrentNumber} setValue={setHighlightCurrentNumber} />
        <LabelledCheckbox label="Highlight candidates:" value={highlightCandidates} setValue={setHighlightCandidates} />
        <LabelledCheckbox label="Highlight selected row:" value={highlightCurrentRow} setValue={setHighlightCurrentRow} />
        <LabelledCheckbox label="Highlight selected column:" value={highlightCurrentCol} setValue={setHighlightCurrentCol} />
        <LabelledCheckbox label="Highlight selected box:" value={highlightCurrentBox} setValue={setHighlightCurrentBox} />
      </div>
      <div className="column">
        <h2>Validation Settings</h2>
        <LabelledCheckbox label="Check rows" value={validateRows} setValue={setValidateRows} />
        <LabelledCheckbox label="Check columns" value={validateCols} setValue={setValidateCols} />
        <LabelledCheckbox label="Check boxes" value={validateBoxes} setValue={setValidateBoxes} />
        <div className="form-row">
          <label>Max search depth:</label>
          <input
            id="numBoxCols"
            type="number"
            aria-label="Okay"
            min={0}
            max={1}
            value={maxSearchDepth}
            onChange={(e) => setMaxSearchDepth(parseInt(e.target.value))}
          />
        </div>
        <div className="form-row">
          <label>Max propagation depth:</label>
          <input
            id="numBoxCols"
            type="number"
            aria-label="Okay"
            min={0}
            max={sudoku.candidates.length}
            value={maxPropagationDepth}
            onChange={(e) => setMaxPropagationDepth(parseInt(e.target.value))}
          />
        </div>
      </div>
    </div>
    <div className="pane">
      <div className="column">
        <h2>Actions</h2>
        <a
          className="button"
          onClick={() => {
            const { candidates } = sudokuBySAT(
              sudoku, {
                validateRows,
                validateCols,
                validateBoxes,
                trustCandidates: true,
              }, {
                doPropagation: true,
                maxSearchDepth: 0,
                maxPropagationDepth: null,
              }
            );
            setSuggestionIndex(-1);
            setSuggestions([]);
            setCandidates(candidates);

            // If there is only one candidate in a cell, set the cell to the candidate value
            for (let i = 0; i < sudoku.n * sudoku.n; i++) {
              const ci = i * sudoku.n;
              let v = 0;
              for (let j = 0; j < sudoku.n; j++) {
                if (candidates[ci + j]) {
                  if (!v) {
                    v = j + 1;
                  } else {
                    v = 0;
                    break;
                  }
                }
              }

              if (v) values[i] = v;
            }
            setValues(Array.from(values));
          }}
        >Propagate candidates</a>

        <a
          className="button"
          onClick={() => {
            const { suggestionIndices } = sudokuBySAT(
              sudoku, {
                validateRows,
                validateCols,
                validateBoxes,
                trustCandidates: true,
              }, {
                doPropagation: false,
                maxSearchDepth: maxSearchDepth,
                maxPropagationDepth: maxPropagationDepth,
              }
            );
            setSuggestionIndex(-1);
            setSuggestions(suggestionIndices);
          }}
        >Generate hints</a>

        <a
          className="button"
          onClick={() => {
            const { errorIndices } = sudokuBySAT(
              sudoku, {
                validateRows,
                validateCols,
                validateBoxes,
                trustCandidates: false,
              }, {
                doPropagation: false,
                maxSearchDepth: 0,
                maxPropagationDepth: 0,
              }
            );

            setErrorIndices(errorIndices);
          }}
        >Validate sudoku</a>

        <a
          className="button"
          onClick={() => {
            setCandidates(initializeCandidatesForBoxDimensions(boxDims));
            setSuggestionIndex(-1);
            setSuggestions([]);
          }}
        >Reset candidates</a>

        <a
          className="button"
          onClick={() => {
            setValues(values.map((v, i) => locked[i] ? v : 0));
            setSuggestionIndex(-1);
            setSuggestions([]);
          }}
        >Reset values</a>

        <a
          className="button"
          onClick={() => {
            setValues(initializeValuesForBoxDimensions(boxDims, 0));
            setCandidates(initializeCandidatesForBoxDimensions(boxDims));
            setLocked(initializeValuesForBoxDimensions(boxDims, false));
            setSuggestionIndex(-1);
            setSuggestions([]);
          }}
        >Reset all</a>

        <a
          className="button"
          onClick={() => {
            setSuggestionIndex((suggestionIndex + 1) % suggestions.length);
          }}
        >See hint ({suggestionIndex + 1}/{suggestions.length})</a>
      </div>
    </div>
    <div className="pane">
      <SudokuDisplay
        sudoku={sudoku}
        showCandidates={showCandidates}
        highlightNumber={highlightCurrentNumber ? currentNumber : 0}
        highlightCandidates={highlightCandidates}
        highlightRow={highlightCurrentRow}
        highlightCol={highlightCurrentCol}
        highlightBox={highlightCurrentBox}
        selectedIndex={selectedIndex}
        errorIndices={errorIndices}
        hint={suggestions[suggestionIndex] || []}
        onClick={
          (r: number, c: number) => {
            const i = r * sudoku.n + c;
            if (skipCellSelection) {
              tryUpdateCellValue(i, currentNumber);
            } else {
              setSelectedIndex(selectedIndex == i ? -1 : i);
              setCurrentNumber(selectedIndex == i ? 0 : sudoku.values[i]);
            }
          }
        }
      />
      <NumberBar
        n={sudoku.n}
        selectedIndex={currentNumber - 1}
        onClick={(i: number) => setCurrentNumber(i + 1)}
      />
    </div>
  </>
}