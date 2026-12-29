import { Formula, FormulaElement, Subformula } from "./formula";

type ParserState = "NewExpression" | "ReadingSymbol" | "ReadingCoeff" | "TryReadingCoeff";

export class FormulaParser {
  static parse(formulaString: string): Formula {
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
}