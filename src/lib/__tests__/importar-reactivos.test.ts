import { describe, expect, it } from "vitest";
import { puntosReactivoCerrado } from "../calificar";
import { audiosFaltantes, cajaValida, claveImportada, claveVF, conLetras, gruposPorRecurso, normalizarImportada, type SalidaImportada } from "../importar-reactivos";
import { reactivosParaAlumno, recursosParaAlumno } from "../plataforma";

type ReactivoIA = SalidaImportada["reactivos"][number];
const reactivo = (x: Partial<ReactivoIA>): ReactivoIA => ({
  tipo: "texto_corto",
  enunciado: "Pregunta",
  opciones: [],
  columnaA: [],
  columnaB: [],
  respuesta: "",
  puntos: 0,
  tema: "",
  habilidad: "",
  recurso: "",
  figuras: [],
  ...x,
});

// Parte del examen de francés de ejemplo: comprensión oral, lectura, asociación con fotos y redacción.
const salida: SalidaImportada = {
  instrucciones: ["Lis attentivement chaque consigne."],
  recursos: [
    { clave: "A1", tipo: "audio", titulo: "Audio 1", texto: "Écoute le dialogue.", audio: 1, pagina: 0, x: 0, y: 0, ancho: 0, alto: 0 },
    { clave: "A2", tipo: "audio", titulo: "Deuxième audio", texto: "", audio: 0, pagina: 0, x: 0, y: 0, ancho: 0, alto: 0 },
    { clave: "L1", tipo: "lectura", titulo: "Premier texte", texto: "Ces diplômés professionnels…\nLa réputation mondiale…", audio: 0, pagina: 2, x: 0.1, y: 0.2, ancho: 0.8, alto: 0.5 },
    { clave: "L1", tipo: "lectura", titulo: "Repetida", texto: "x", audio: 0, pagina: 2, x: 0, y: 0, ancho: 1, alto: 1 },
    { clave: "I1", tipo: "imagen", titulo: "Sin región", texto: "", audio: 0, pagina: 9, x: 0, y: 0, ancho: 1, alto: 1 },
  ],
  reactivos: [
    reactivo({ tipo: "opcion_multiple", enunciado: "De quelle nouvelle forme de travail parle-t-il ?", opciones: ["☐ 1. Le coworking.", "☐ 2. Le travail collaboratif.", "☐ 3. Le télétravail."], respuesta: "1", puntos: 2, recurso: "A1" }),
    reactivo({ tipo: "seleccion_multiple", enunciado: "Comment définit-il cette forme de travail ?", opciones: ["a) A", "b) B", "c) C"], respuesta: "b, c", puntos: 3, recurso: "A1" }),
    reactivo({ tipo: "verdadero_falso", enunciado: "Les salariés sont moins productifs.", respuesta: "Faux", puntos: 2, recurso: "A1" }),
    reactivo({ tipo: "verdadero_falso", enunciado: "La télévision est le loisir préféré des Français.", respuesta: "Vrai", puntos: 2, recurso: "A2" }),
    reactivo({ tipo: "texto_corto", enunciado: "Dans quels domaines l'excellence est-elle reconnue ?", puntos: 4, recurso: "L1" }),
    reactivo({
      tipo: "relacion_columnas",
      enunciado: "Associe chaque photo à l'étape correspondante.",
      columnaA: ["Étape 1", "Étape 2", "Étape 3"],
      columnaB: ["Photo a", "Photo b", "Photo c"],
      puntos: 6,
      figuras: [
        { etiqueta: "a", pagina: 5, x: 0.1, y: 0.3, ancho: 0.2, alto: 0.15 },
        { etiqueta: "b", pagina: 5, x: 40, y: 30, ancho: 20, alto: 15 },
        { etiqueta: "c", pagina: 7, x: 0.7, y: 0.3, ancho: 0.2, alto: 0.15 },
      ],
    }),
    reactivo({ tipo: "texto_largo", enunciado: "Choisis un sujet et écris un texte d'environ 100 mots.", puntos: 25 }),
    reactivo({ tipo: "grabacion_voz", enunciado: "Production orale en continu.", puntos: 15, recurso: "NO-EXISTE" }),
  ],
  omitidas: ["Production orale en interaction (10 points): se evalúa en vivo."],
};

describe("normalizarImportada", () => {
  const n = normalizarImportada(salida, { paginas: 6, audios: 1, escala: 100 });

  it("conserva los recursos con ids propios, sin repetidos ni regiones inválidas", () => {
    expect(n.recursos.map((r) => [r.id, r.tipo, r.titulo])).toEqual([
      ["r1", "audio", "Audio 1"],
      ["r2", "audio", "Deuxième audio"],
      ["r3", "lectura", "Premier texte"],
    ]);
    expect(n.recursos[0].audio).toBe(1);
    // El profesor subió un solo audio: el segundo queda sin archivo.
    expect(n.recursos[1].audio).toBeUndefined();
    expect(n.recursos[2].recorte?.pagina).toBe(2);
    // Con recorte del original no se transcribe: el alumno ve la región tal cual.
    expect(n.recursos[2].texto).toBeUndefined();
  });

  it("une en un solo recurso la lectura que sigue en otra página y conserva el texto si no hay recorte", () => {
    const m = normalizarImportada(
      {
        ...salida,
        recursos: [
          { clave: "L1", tipo: "lectura", titulo: "Premier texte (1/2)", texto: "", audio: 0, pagina: 2, x: 0.1, y: 0.5, ancho: 0.8, alto: 0.4 },
          { clave: "L1b", tipo: "lectura", titulo: "Premier texte (2/2)", texto: "", audio: 0, pagina: 3, x: 0.1, y: 0.05, ancho: 0.8, alto: 0.3 },
          { clave: "L2", tipo: "lectura", titulo: "Texte du Word", texto: "Bonjour à tous.", audio: 0, pagina: 0, x: 0, y: 0, ancho: 0, alto: 0 },
        ],
        reactivos: [reactivo({ recurso: "L1" }), reactivo({ recurso: "L1b" }), reactivo({ recurso: "L2" })],
      },
      { paginas: 6, audios: 0, escala: 100 },
    );
    expect(m.recursos.map((r) => [r.id, r.titulo])).toEqual([
      ["r1", "Premier texte"],
      ["r2", "Texte du Word"],
    ]);
    expect(m.recursos[0].recortesExtra?.map((c) => c.pagina)).toEqual([3]);
    expect(m.recursos[1].texto).toBe("Bonjour à tous.");
    expect(m.reactivos.map((r) => r.recurso)).toEqual(["r1", "r1", "r2"]);
  });

  it("respeta el tipo de cada reactivo y lo pasa a los tipos de la app", () => {
    expect(n.reactivos.map((r) => r.tipo)).toEqual([
      "opcion_multiple",
      "seleccion_multiple",
      "verdadero_falso",
      "verdadero_falso",
      "abierto",
      "relacion_columnas",
      "abierto",
      "carga_archivo",
    ]);
    expect(n.reactivos[4].lineas).toBe(3);
    expect(n.reactivos[6].lineas).toBe(10);
    expect(n.reactivos[7].grabacion).toBe(true);
    expect(n.reactivos.map((r) => r.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("pone letras a las opciones y convierte la clave numerada", () => {
    expect(n.reactivos[0].opciones).toEqual(["a) Le coworking.", "b) Le travail collaboratif.", "c) Le télétravail."]);
    expect(n.reactivos[0].respuesta).toBe("a");
    expect(n.reactivos[1].respuesta).toBe("b, c");
    expect(n.reactivos[2].respuesta).toBe("F");
    expect(n.reactivos[3].respuesta).toBe("V");
    expect(n.reactivos[5].columnaA).toEqual(["1. Étape 1", "2. Étape 2", "3. Étape 3"]);
    expect(n.reactivos[5].columnaB).toEqual(["a) Photo a", "b) Photo b", "c) Photo c"]);
  });

  it("enlaza cada reactivo con su recurso y descarta claves que no existen", () => {
    expect(n.reactivos.map((r) => r.recurso)).toEqual(["r1", "r1", "r1", "r2", "r3", undefined, undefined, undefined]);
  });

  it("recorta solo las figuras dentro del examen (acepta porcentajes)", () => {
    expect(n.figuras[5].map((f) => f.etiqueta)).toEqual(["a", "b"]);
    expect(n.figuras[5][1].recorte.x).toBeCloseTo(0.388, 3);
    expect(n.figuras[0]).toEqual([]);
  });

  it("usa los puntos del examen y guarda lo que no se pasó", () => {
    expect(n.reactivos.map((r) => r.puntos)).toEqual([2, 3, 2, 2, 4, 6, 25, 15]);
    expect(n.omitidas).toHaveLength(1);
    expect(n.instrucciones).toEqual(["Lis attentivement chaque consigne."]);
  });

  it("reparte la escala si el examen no trae puntos", () => {
    const sin = normalizarImportada({ ...salida, reactivos: salida.reactivos.slice(0, 4).map((r) => ({ ...r, puntos: 0 })) }, { paginas: 6, audios: 1, escala: 100 });
    expect(sin.reactivos.reduce((s, r) => s + r.puntos, 0)).toBeCloseTo(100);
  });

  it("califica por código con la clave convertida", () => {
    expect(puntosReactivoCerrado(n.reactivos[0], "a")).toBe(2);
    expect(puntosReactivoCerrado(n.reactivos[0], "b")).toBe(0);
    expect(puntosReactivoCerrado(n.reactivos[2], "F")).toBe(2);
  });
});

describe("claves y cajas", () => {
  it("reconoce verdadero o falso en varios idiomas", () => {
    expect(["V", "Verdadero", "Vrai", "True", "richtig"].map(claveVF)).toEqual(["V", "V", "V", "V", "V"]);
    expect(["F", "Falso", "Faux", "False", "falsch"].map(claveVF)).toEqual(["F", "F", "F", "F", "F"]);
    expect(claveVF("")).toBe("");
  });

  it("no inventa claves fuera de las opciones", () => {
    expect(claveImportada("opcion_multiple", "e", ["a) x", "b) y"])).toBe("");
    expect(claveImportada("si_no", "Oui", [])).toBe("Sí");
    expect(claveImportada("si_no", "Non", [])).toBe("No");
  });

  it("quita casillas y numeración de las opciones", () => {
    expect(conLetras(["□ 1. Uno", "2) Dos", "c) Tres"])).toEqual(["a) Uno", "b) Dos", "c) Tres"]);
  });

  it("limita la caja a la página y descarta las vacías", () => {
    expect(cajaValida({ pagina: 1, x: 0.9, y: 0.9, ancho: 0.5, alto: 0.5 }, 1)).toEqual({ pagina: 1, x: 0.888, y: 0.888, ancho: 0.112, alto: 0.112 });
    expect(cajaValida({ pagina: 0, x: 0, y: 0, ancho: 1, alto: 1 }, 3)).toBeUndefined();
    expect(cajaValida({ pagina: 1, x: 0, y: 0, ancho: 0, alto: 0.3 }, 3)).toBeUndefined();
  });
});

describe("vista del alumno", () => {
  it("agrupa los reactivos seguidos que comparten recurso", () => {
    const g = gruposPorRecurso([{ recurso: "r1" }, { recurso: "r1" }, {}, { recurso: "r2" }, { recurso: "r1" }]);
    expect(g.map((x) => [x.recurso, x.reactivos.length])).toEqual([
      ["r1", 2],
      [undefined, 1],
      ["r2", 1],
      ["r1", 1],
    ]);
  });

  it("da al alumno las direcciones de audios, recortes y figuras, sin la clave", () => {
    const recursos = [
      { id: "r1", tipo: "audio" as const, titulo: "Audio 1", archivo: "actividades/x/recursos/audio-1.mp3", clase: "audio" as const },
      { id: "r2", tipo: "audio" as const, titulo: "Audio 2" },
      { id: "r3", tipo: "lectura" as const, titulo: "Texte", texto: "Bonjour", imagen: "actividades/x/recursos/r3.jpg" },
    ];
    const vista = recursosParaAlumno({ recursosReactivos: recursos });
    expect(vista[0].audio).toBe("/api/archivos/actividades/x/recursos/audio-1.mp3");
    expect(vista[2].imagen).toBe("/api/archivos/actividades/x/recursos/r3.jpg");
    expect(audiosFaltantes(recursos).map((r) => r.id)).toEqual(["r2"]);
    const [r] = reactivosParaAlumno({
      reactivos: [{ numero: 1, tipo: "relacion_columnas", enunciado: "Associe", respuesta: "1-b", puntos: 2, tema: "", habilidad: "", pagina: 1, recurso: "r1", figuras: [{ archivo: "actividades/x/recursos/reactivo-1-1.jpg", etiqueta: "a" }] }],
    });
    expect(r.recurso).toBe("r1");
    expect(r.figuras).toEqual([{ url: "/api/archivos/actividades/x/recursos/reactivo-1-1.jpg", etiqueta: "a" }]);
    expect(r).not.toHaveProperty("respuesta");
  });
});
