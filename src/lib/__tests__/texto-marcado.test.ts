import { describe, expect, it } from "vitest";
import { anotacionesTexto, esTextoLargo, marcasDeTexto, ubicarFragmento } from "../texto-marcado";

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

describe("esTextoLargo", () => {
  it("reconoce producciones escritas", () => {
    expect(esTextoLargo({ tipo: "abierto", lineas: 10 }, "Hola")).toBe(true);
    expect(esTextoLargo({ tipo: "abierto", lineas: 3 }, "Corta")).toBe(false);
    expect(esTextoLargo({ tipo: "abierto", lineas: 3 }, Array(30).fill("palabra").join(" "))).toBe(true);
    expect(esTextoLargo({ tipo: "numerica", lineas: 10 }, "9.8")).toBe(false);
    expect(esTextoLargo({ tipo: "abierto", lineas: 10 }, "   ")).toBe(false);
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
