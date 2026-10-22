type Token = { kind: "number" | "operator" | "cell" | "left" | "right"; value: string };

const tokenPattern = /\s*(?:(\d+(?:\.\d+)?)|([A-Z]+\d+)|([-+*/])|(\()|(\)))/gy;

function tokenize(source: string): Token[] {
  const expression = source.trim().replace(/^=/, "").toUpperCase();
  if (!expression) throw new Error("La fórmula está vacía");
  const tokens: Token[] = [];
  let cursor = 0;
  while (cursor < expression.length) {
    tokenPattern.lastIndex = cursor;
    const match = tokenPattern.exec(expression);
    if (!match || match.index !== cursor) throw new Error("Fórmula inválida");
    cursor = tokenPattern.lastIndex;
    tokens.push(match[1] ? { kind: "number", value: match[1] } : match[2] ? { kind: "cell", value: match[2] } : match[3] ? { kind: "operator", value: match[3] } : match[4] ? { kind: "left", value: "(" } : { kind: "right", value: ")" });
  }
  return tokens;
}

export function evaluateFormula(raw: string, cells: Record<string, string | number> = {}) {
  const input = String(raw ?? "").trim();
  if (!input) return 0;
  if (!input.startsWith("=")) {
    const number = Number(input.replace(/,/g, ""));
    if (!Number.isFinite(number)) throw new Error("Debe ser un número o una fórmula que empiece por =");
    return number;
  }
  const tokens = tokenize(input);
  let position = 0;
  const primary = (): number => {
    const token = tokens[position++];
    if (!token) throw new Error("Fórmula incompleta");
    if (token.kind === "number") return Number(token.value);
    if (token.kind === "cell") {
      const value = cells[token.value];
      if (value === undefined) throw new Error(`Referencia desconocida: ${token.value}`);
      return evaluateFormula(String(value), cells);
    }
    if (token.kind === "operator" && token.value === "-") return -primary();
    if (token.kind === "left") {
      const value = addSub();
      if (tokens[position++]?.kind !== "right") throw new Error("Falta cerrar paréntesis");
      return value;
    }
    throw new Error("Fórmula inválida");
  };
  const mulDiv = (): number => {
    let value = primary();
    while (tokens[position]?.kind === "operator" && "*/".includes(tokens[position].value)) {
      const operator = tokens[position++].value;
      const right = primary();
      if (operator === "/" && right === 0) throw new Error("No se puede dividir por cero");
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  };
  function addSub(): number {
    let value = mulDiv();
    while (tokens[position]?.kind === "operator" && "+-".includes(tokens[position].value)) {
      const operator = tokens[position++].value;
      value = operator === "+" ? value + mulDiv() : value - mulDiv();
    }
    return value;
  }
  const result = addSub();
  if (position !== tokens.length || !Number.isFinite(result)) throw new Error("Fórmula inválida");
  return result;
}
