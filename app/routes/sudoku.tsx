import type React from "react";
import "../css/sudoku.css"
import { useState } from "react";

class SudokuData {
  n: number;
  boxDims: { rows: number, cols: number };
  values: Array<number>;

  constructor(
    boxDims: { rows: number, cols: number },
    values: Array<number>
  ) {
    this.boxDims = boxDims;
    this.n = this.boxDims.rows * this.boxDims.cols;
    this.values = values;

    const numValues = this.n * this.n;
    if (values.length != numValues)
      throw new Error(`Expected ${numValues} values; got ${values.length}`);
  }

  get(r: number, c: number): number {
    return this.values[r * this.n + c];
  }

  set(r: number, c: number, v: number): void {
    this.values[r * this.n + c] = v;
  }
}

function SudokuDisplay(
  {
    sudoku,
    onClick,
  }: {
    sudoku: SudokuData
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
          const v = sudoku.get(r, c);
          cells.push(
            <div
              className={`cell value-${v ? 'known' : 'unknown'}`}
              key={`cell-${i}`}
              onClick={() => onClick(r, c)}
            >
              <p>
                {v || null}
              </p>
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

function getInitialValues(
  boxDims: { rows: number, cols: number }
): Array<number> {
  const values: Array<number> = [];
  const n = boxDims.rows * boxDims.cols;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      values.push(r * n + c);
    }
  }

  return values;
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

function initializeValuesForBoxDimensions(dims: Dimensions): Array<number> {
  const n = dims.rows * dims.cols;
  return new Array<number>(n * n);
}

export default function SudokuPage() {
  const [boxDims, setBoxDims] = useState({ rows: 3, cols: 3 });
  const [values, setValues] = useState(initializeValuesForBoxDimensions(boxDims));
  const [candidates, setCandidates] = useState([] as Array<Array<number>>);
  const [currentNumber, setCurrentNumber] = useState(1);

  function updateBoxDims(
    dims: Dimensions
  ) {
    setBoxDims(dims);
    setValues(initializeValuesForBoxDimensions(dims));
  }

  const sudoku = new SudokuData(boxDims, values);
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
      </div>
    </div>
    <div className="column">
      <SudokuDisplay
        sudoku={sudoku}
        onClick={
          (r: number, c: number) => {
            values[r * sudoku.n + c] = values[r * sudoku.n + c] == currentNumber ? 0 : currentNumber;
            setValues(Array.from(values));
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