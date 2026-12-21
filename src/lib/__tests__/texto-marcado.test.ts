import { describe, expect, it } from "vitest";
import { anotacionesTexto, esTextoLargo, marcasDeTexto, ubicarFragmento } from "../texto-marcado";
import { criteriosDelReactivo, produccionesEscritas } from "../elementos";

const texto = "Hier, je suis allé à la plage avec mes amis.\nLes enfants est très contents et nous avons mangé des glaces.";

describe("ubicarFragmento", () => {
  it("encuentra el fragmento exacto", () => {
    const u = ubicarFragmento(texto, "Les enfants est");
    expect(u && texto.slice(u.inicio, u.fin)).toBe("Les enfants est");
  });

  it("no distingue mayúsculas, acentos, comillas ni espacios", () => {
    const u = ubicarFragmento(texto, "«je  suis alle a LA plage»");
    expect(u && texto.slice(u.inicio, u.fin)).toBe("je suis allé à la plage");
  });

  it("cruza el salto de renglón como un espacio", () => {
    const u = ubicarFragmento(texto, "mes amis. les enfants");
    expect(u && texto.slice(u.inicio, u.fin)).toBe("mes amis.\nLes enfants");
  });

  it("devuelve undefined si el fragmento no está", () => {
    expect(ubicarFragmento(texto, "la montagne")).toBeUndefined();
    expect(ubicarFragmento(texto, "  ")).toBeUndefined();
  });
});

describe("marcasDeTexto", () => {
  it("ubica errores sin encimarse, en orden, y un tramo por criterio", () => {
    const m = marcasDeTexto(
      texto,
      [
        { fragmento: "est très contents", comentario: "Concordancia: «sont»." },
        { fragmento: "enfants est", comentario: "Se encima con el anterior." },
        { fragmento: "no existe", comentario: "No se ubica." },
        { fragmento: "Hier", comentario: "  " },
        { fragmento: "allé", comentario: "Bien, pero revisa el acuerdo." },
      ],
      ["avons mangé des glaces", "", "nada de esto"],
      3,
    );
    expect(m.errores.map((e) => texto.slice(e.inicio, e.fin))).toEqual(["allé", "est très contents"]);
    expect(m.elementos[0] && texto.slice(m.elementos[0].inicio, m.elementos[0].fin)).toBe("avons mangé des glaces");
    expect(m.elementos[1]).toBeNull();
    expect(m.elementos[2]).toBeNull();
  });
});

describe("anotacionesTexto", () => {
  it("numera en orden de lectura y deja al final los criterios sin lugar en el texto", () => {
    const actividad = {
      criterios: [
        { nombre: "Contenido", descripcion: "", porcentaje: 50 },
        { nombre: "Gramática", descripcion: "", porcentaje: 50 },
      ],
    };
    const lista = anotacionesTexto(actividad, { numero: 25, puntos: 10 }, {
      criterios: [1, 0.5],
      marcasTexto: { errores: [{ inicio: 50, fin: 60, comentario: "B" }, { inicio: 5, fin: 9, comentario: "A" }], elementos: [{ inicio: 0, fin: 4 }, null] },
    });
    expect(lista.map((a) => [a.numeral, a.nombre, a.ok])).toEqual([
      ["25.1", "Contenido", true],
      ["25.2", "A", false],
      ["25.3", "B", false],
      ["25.4", "Gramática", false],
    ]);
    expect(lista[0].puntos).toEqual({ obtenidos: 5, total: 5 });
    expect(lista[0].tramo).toEqual({ inicio: 0, fin: 4 });
    expect(lista[3].tramo).toBeUndefined();
  });
});

describe("producciones escritas y comprensión", () => {
  const criterios = [
    { nombre: "Contenido", descripcion: "", porcentaje: 40 },
    { nombre: "Coherencia", descripcion: "", porcentaje: 30 },
    { nombre: "Elementos lingüísticos", descripcion: "", porcentaje: 30 },
  ];
  const reactivos = [
    { numero: 13, tipo: "abierto" as const, enunciado: "Pourquoi Julie est-elle triste ?", lineas: 3 },
    { numero: 14, tipo: "abierto" as const, enunciado: "Qu'est-ce que Marc propose à la fin du texte ?", lineas: 6 },
    { numero: 25, tipo: "abierto" as const, enunciado: "Choisis un sujet et écris un texte d'environ 100 mots.", lineas: 10 },
  ].map((r) => ({ ...r, respuesta: "", puntos: 5, tema: "", habilidad: "", pagina: 1 }));
  const act = { criterios, reactivos };

  it("solo la redacción es producción escrita", () => {
    expect([...produccionesEscritas(act)]).toEqual([25]);
  });

  it("los criterios generales de redacción no califican las preguntas de comprensión", () => {
    expect(criteriosDelReactivo(act, 13)).toEqual([]);
    expect(criteriosDelReactivo(act, 14)).toEqual([]);
    expect(criteriosDelReactivo(act, 25)).toHaveLength(3);
    expect(esTextoLargo(act, reactivos[1], Array(40).fill("mot").join(" "))).toBe(false);
    expect(esTextoLargo(act, reactivos[2], "Le week-end dernier…")).toBe(true);
  });

  it("criterio asignado a un reactivo lo vuelve producción; sin señales, decide el espacio largo", () => {
    expect([...produccionesEscritas({ criterios: [{ nombre: "Ortografía", descripcion: "", porcentaje: 100, reactivos: [13] }], reactivos })]).toEqual([13, 25]);
    const sinSenal = reactivos.map((r) => ({ ...r, enunciado: "Responde." }));
    expect([...produccionesEscritas({ criterios, reactivos: sinSenal })]).toEqual([14, 25]);
  });

  it("sin producciones, los criterios generales aplican a todos los abiertos (como antes)", () => {
    const cortos = reactivos.map((r) => ({ ...r, enunciado: "Responde.", lineas: 3 }));
    expect(criteriosDelReactivo({ criterios, reactivos: cortos }, 13)).toHaveLength(3);
  });
});
