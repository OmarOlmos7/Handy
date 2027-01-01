// Evaluador seguro de expresiones en x para las gráficas de la solución (por ejemplo los tramos
// de V(x) y M(x)). La IA escribe la expresión; el código la evalúa y dibuja la gráfica, así los
// números de la gráfica salen del cálculo y no de un dibujo a mano alzada.
// Admite: números, x, pi, e, + - * / ^, paréntesis, multiplicación implícita (2x, 3(x-1), x(x+1))
// y las funciones sin, cos, tan, sen, tg, exp, ln, log, sqrt y abs. Nada más se ejecuta.

type Nodo =
  | { t: "num"; v: number }
  | { t: "x" }
  | { t: "neg"; a: Nodo }
  | { t: "op"; op: "+" | "-" | "*" | "/" | "^"; a: Nodo; b: Nodo }
  | { t: "fn"; f: (n: number) => number; a: Nodo };

const FUNCIONES: Record<string, (n: number) => number> = {
  sin: Math.sin,
  sen: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  tg: Math.tan,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log10,
  sqrt: Math.sqrt,
  raiz: Math.sqrt,
  abs: Math.abs,
};

type Token = { t: "num"; v: number } | { t: "id"; v: string } | { t: "sim"; v: string };

function tokenizar(texto: string): Token[] | null {
  const s = texto
    .replace(/\\cdot|\\times|·|×/g, "*")
    .replace(/[−–]/g, "-")
    .replace(/\*\*/g, "^")
    .replace(/\\left|\\right|\\/g, "")
    .replace(/[{]/g, "(")
    .replace(/[}]/g, ")")
    .replace(/,/g, ".");
  const tokens: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
    } else if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
      if (!m) return null;
      tokens.push({ t: "num", v: Number(m[0]) });
      i += m[0].length;
    } else if (/[a-zA-Zπ]/.test(c)) {
      const m = /^([a-zA-Z]+|π)/.exec(s.slice(i))!;
      tokens.push({ t: "id", v: m[0].toLowerCase() });
      i += m[0].length;
    } else if ("+-*/^()[]".includes(c)) {
      tokens.push({ t: "sim", v: c === "[" ? "(" : c === "]" ? ")" : c });
      i++;
    } else {
      return null;
    }
  }
  return tokens;
}

/** Separa identificadores pegados ("xsin", "pix") en nombres conocidos; null si alguno no lo es. */
function partirId(id: string): string[] | null {
  const conocidos = ["sqrt", "raiz", "sin", "sen", "cos", "tan", "exp", "abs", "log", "ln", "tg", "pi", "π", "x", "e"];
  const partes: string[] = [];
  let resto = id;
  while (resto) {
    const k = conocidos.find((n) => resto.startsWith(n));
    if (!k) return null;
    partes.push(k);
    resto = resto.slice(k.length);
  }
  return partes;
}

class Parser {
  private i = 0;
  constructor(private tokens: Token[]) {}

  private ver(): Token | undefined {
    return this.tokens[this.i];
  }

  private es(v: string) {
    const t = this.ver();
    return t?.t === "sim" && t.v === v;
  }

  analizar(): Nodo | null {
    const n = this.suma();
    return n && this.i === this.tokens.length ? n : null;
  }

  private suma(): Nodo | null {
    let a = this.producto();
    while (a && (this.es("+") || this.es("-"))) {
      const op = (this.tokens[this.i++] as { v: "+" | "-" }).v;
      const b = this.producto();
      if (!b) return null;
      a = { t: "op", op, a, b };
    }
    return a;
  }

  /** ¿El siguiente token empieza un factor (para la multiplicación implícita)? */
  private empiezaFactor() {
    const t = this.ver();
    return !!t && (t.t === "num" || t.t === "id" || (t.t === "sim" && t.v === "("));
  }

  private producto(): Nodo | null {
    let a = this.unario();
    while (a) {
      if (this.es("*") || this.es("/")) {
        const op = (this.tokens[this.i++] as { v: "*" | "/" }).v;
        const b = this.unario();
        if (!b) return null;
        a = { t: "op", op, a, b };
      } else if (this.empiezaFactor()) {
        const b = this.potencia();
        if (!b) return null;
        a = { t: "op", op: "*", a, b };
      } else break;
    }
    return a;
  }

  private unario(): Nodo | null {
    if (this.es("-")) {
      this.i++;
      const a = this.unario();
      return a && { t: "neg", a };
    }
    if (this.es("+")) {
      this.i++;
      return this.unario();
    }
    return this.potencia();
  }

  private potencia(): Nodo | null {
    const base = this.primario();
    if (!base) return null;
    if (this.es("^")) {
      this.i++;
      const exp = this.unario();
      return exp && { t: "op", op: "^", a: base, b: exp };
    }
    return base;
  }

  private primario(): Nodo | null {
    const t = this.ver();
    if (!t) return null;
    if (t.t === "num") {
      this.i++;
      return { t: "num", v: t.v };
    }
    if (t.t === "sim" && t.v === "(") {
      this.i++;
      const a = this.suma();
      if (!a || !this.es(")")) return null;
      this.i++;
      return a;
    }
    if (t.t === "id") {
      const partes = partirId(t.v);
      if (!partes) return null;
      this.i++;
      // Lo que va pegado (por ejemplo "xsin(x)") se multiplica; una función toma el factor siguiente.
      const crear = (k: number): Nodo | null => {
        const p = partes[k];
        const fn = FUNCIONES[p];
        if (fn) {
          const arg = k + 1 < partes.length ? crear(k + 1) : this.potencia();
          return arg && { t: "fn", f: fn, a: arg };
        }
        const hoja: Nodo = p === "x" ? { t: "x" } : p === "e" ? { t: "num", v: Math.E } : { t: "num", v: Math.PI };
        if (k + 1 < partes.length) {
          const resto = crear(k + 1);
          return resto && { t: "op", op: "*", a: hoja, b: resto };
        }
        return hoja;
      };
      return crear(0);
    }
    return null;
  }
}

function evaluar(n: Nodo, x: number): number {
  switch (n.t) {
    case "num":
      return n.v;
    case "x":
      return x;
    case "neg":
      return -evaluar(n.a, x);
    case "fn":
      return n.f(evaluar(n.a, x));
    case "op": {
      const a = evaluar(n.a, x);
      const b = evaluar(n.b, x);
      return n.op === "+" ? a + b : n.op === "-" ? a - b : n.op === "*" ? a * b : n.op === "/" ? a / b : Math.pow(a, b);
    }
  }
}

/** Convierte la expresión en una función de x, o null si no se puede leer. */
export function compilarExpresion(texto: string): ((x: number) => number) | null {
  // Se aceptan "V(x) = …" o "y = …": se toma lo que va después del último "=".
  const limpia = texto.replace(/\$/g, "").split("=").pop()!.trim();
  if (!limpia || limpia.length > 400) return null;
  const tokens = tokenizar(limpia);
  if (!tokens?.length) return null;
  const arbol = new Parser(tokens).analizar();
  return arbol ? (x: number) => evaluar(arbol, x) : null;
}
