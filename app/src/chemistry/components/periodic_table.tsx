import ptable_data from "~/data/ptable.json"
import type { ChemicalElement } from "../types";

export default function PeriodicTable() {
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