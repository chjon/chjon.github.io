import type React from "react";
import "../css/sudoku.css"
import { useCallback, useEffect, useState } from "react";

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
}: {
  boxDims: Dimensions,
  candidates: Array<boolean>
}) {
  const subcellRows: Array<React.JSX.Element> = [];
  for (let r = 0; r < boxDims.rows; r++) {
    const subcellRow: Array<React.JSX.Element> = [];
    for (let c = 0; c < boxDims.cols; c++) {
      const i = r * boxDims.cols + c;
      subcellRow.push(
      <div className="subcell">
        <p>{candidates[i] ? i + 1 : null}</p>
      </div>)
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
    onClick,
  }: {
    sudoku: SudokuData,
    showCandidates: boolean,
    onClick: (r: number, c: number) => void
  }
) {
  const boxDims = sudoku.boxDims;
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
                  ? <SudokuCellCandidateDisplay boxDims={boxDims} candidates={cellInfo.candidates}/>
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

type Dimensions = {
  rows: number;
  cols: number;
}

function initializeValuesForBoxDimensions<T>(dims: Dimensions, initialValue: T): Array<T> {
  const n = dims.rows * dims.cols;
  return new Array<number>(n * n).map(_ => initialValue);
}

function initializeCandidatesForBoxDimensions(dims: Dimensions): Array<boolean> {
  const n = dims.rows * dims.cols;
  return new Array(n * n * n).map(_ => true);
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
  return <div className="row">
    <label>{label}</label>
    <p
      className={`checkbox ${value ? "selected" : "unselected"}`}
      onClick={(e) => setValue(!value)}
    >{value ? "✔" : "✗"}</p>
  </div>
}

export default function SudokuPage() {
  const [boxDims, setBoxDims] = useState({ rows: 3, cols: 3 });
  const n = boxDims.rows * boxDims.cols;
  const [values, setValues] = useState(initializeValuesForBoxDimensions(boxDims, 0));
  const [candidates, setCandidates] = useState(initializeCandidatesForBoxDimensions(boxDims));
  const [locked, setLocked] = useState(initializeValuesForBoxDimensions(boxDims, false));
  const [currentNumber, setCurrentNumber] = useState(1);
  const [showCandidates, setShowCandidates] = useState(true);
  const [lockInputs, setLockInputs] = useState(true);
  const [candidateMode, setCandidateMode] = useState(false);

  // Bind key event handlers
  const toggleCandidateMode = () => { setCandidateMode(!candidateMode) }
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    switch (event.code) {
      case "ShiftLeft": toggleCandidateMode(); break;
      case "Numpad0": case "Digit0": setCurrentNumber(0); break;
      case "Numpad1": case "Digit1": setCurrentNumber(1 <= n ? 1 : 0); break;
      case "Numpad2": case "Digit2": setCurrentNumber(2 <= n ? 2 : 0); break;
      case "Numpad3": case "Digit3": setCurrentNumber(3 <= n ? 3 : 0); break;
      case "Numpad4": case "Digit4": setCurrentNumber(4 <= n ? 4 : 0); break;
      case "Numpad5": case "Digit5": setCurrentNumber(5 <= n ? 5 : 0); break;
      case "Numpad6": case "Digit6": setCurrentNumber(6 <= n ? 6 : 0); break;
      case "Numpad7": case "Digit7": setCurrentNumber(7 <= n ? 7 : 0); break;
      case "Numpad8": case "Digit8": setCurrentNumber(8 <= n ? 8 : 0); break;
      case "Numpad9": case "Digit9": setCurrentNumber(9 <= n ? 9 : 0); break;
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
    setValues(initializeValuesForBoxDimensions(dims, 0));
    setCandidates(initializeCandidatesForBoxDimensions(dims));
    setLocked(initializeValuesForBoxDimensions(dims, false));
  }

  const sudoku = new SudokuData(boxDims, values, candidates, locked);
  return <>
    <div className="column">
      <h1>Sudoku</h1>
      <div>
        <h2>Settings</h2>
        <div className="row">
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

        <div className="row">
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
        <LabelledCheckbox label="Show candidates:" value={showCandidates} setValue={setShowCandidates} />
        <LabelledCheckbox label="Candidate mode:" value={candidateMode} setValue={setCandidateMode} />
      </div>
    </div>
    <div className="column">
      <SudokuDisplay
        sudoku={sudoku}
        showCandidates={showCandidates}
        onClick={
          (r: number, c: number) => {
            const i = r * sudoku.n + c;
            if (!candidateMode) {
              if (!lockInputs && locked[i])
                return;
              values[i] = values[i] == currentNumber ? 0 : currentNumber;
              if (lockInputs)
                locked[i] = values[i] != 0;
              
              setValues(Array.from(values));
              setLocked(Array.from(locked));
            } else if (currentNumber && !values[i]) {
              const ci = i * sudoku.n + (currentNumber - 1);
              candidates[ci] = !candidates[ci];
              setCandidates(Array.from(candidates));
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