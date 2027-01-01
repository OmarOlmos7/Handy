import { describe, expect, it } from "vitest";
import { puntosReactivoCerrado } from "../calificar";
import { compilarManual, espaciosDeTexto, normalizarSecciones, reactivoDeManual, recursosAlFinal, seccionesDeEstructura, urlSegura, videoIncrustado } from "../manual";
import { reactivosParaAlumno, recursosParaAlumno, respuestaComoTexto } from "../plataforma";
import type { SeccionManual } from "../tipos";

describe("seccionesDeEstructura", () => {
  it("un renglón por sección, sin viñetas ni numeración, con su guía después de los dos puntos", () => {
    const s = seccionesDeEstructura("1. Introducción: lectura con imagen\n- Práctica - preguntas de opción múltiple\n\n  Cierre  ");
    expect(s.map((x) => x.titulo)).toEqual(["Introducción", "Práctica", "Cierre"]);
    expect(s[0].guia).toBe("lectura con imagen");
    expect(s[1].guia).toBe("preguntas de opción múltiple");
    expect(s[2].guia).toBeUndefined();
    expect(s.every((x) => x.bloques.length === 0)).toBe(true);
  });
  it("sin renglones útiles queda una sección con el título de la actividad", () => {
    expect(seccionesDeEstructura("  \n", "Leyes de Newton")).toEqual([{ id: "s1", titulo: "Leyes de Newton", bloques: [] }]);
  });
});

describe("ligas y videos", () => {
  it("solo http y https", () => {
    expect(urlSegura("javascript:alert(1)")).toBeUndefined();
    expect(urlSegura("data:text/html,hola")).toBeUndefined();
    expect(urlSegura("phet.colorado.edu/es")).toBe("https://phet.colorado.edu/es");
    expect(urlSegura("http://ejemplo.mx/a")).toBe("http://ejemplo.mx/a");
  });
  it("YouTube y Vimeo se incrustan; otros sitios no", () => {
    expect(videoIncrustado("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(videoIncrustado("https://youtu.be/dQw4w9WgXcQ?t=3")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(videoIncrustado("https://vimeo.com/76979871")).toBe("https://player.vimeo.com/video/76979871");
    expect(videoIncrustado("https://ejemplo.mx/video.mp4")).toBeUndefined();
  });
});

describe("normalizarSecciones", () => {
  it("quita tipos desconocidos, archivos de otra actividad y reactivos que no van en el formato", () => {
    const s = normalizarSecciones(
      [
        {
          id: "s1",
          titulo: "Uno",
          bloques: [
            { id: "a", tipo: "texto", texto: "Hola" },
            { id: "b", tipo: "script", texto: "x" },
            { id: "c", tipo: "imagen", archivo: "actividades/otra/recursos/manual/1.jpg" },
            { id: "d", tipo: "imagen", archivo: "actividades/act1/recursos/manual/2.jpg", nombre: "foto.jpg" },
            { id: "e", tipo: "liga", url: "javascript:alert(1)" },
            { id: "f", tipo: "reactivo", reactivo: { tipo: "numerica", enunciado: "2+2", puntos: 5, respuesta: "4" } },
            { id: "g", tipo: "tabla", tabla: [["a", "b", "c"], ["1"]] },
          ],
        },
      ],
      "act1",
      "manuscrita",
    );
    const b = s[0].bloques;
    expect(b.map((x) => x.id)).toEqual(["a", "c", "d", "e", "g"]);
    expect(b[1].archivo).toBeUndefined();
    expect(b[2]).toMatchObject({ archivo: "actividades/act1/recursos/manual/2.jpg", clase: "imagen", nombre: "foto.jpg" });
    expect(b[3].url).toBeUndefined();
    expect(b[4].tabla).toEqual([
      ["a", "b", "c"],
      ["1", "", ""],
    ]);
  });
});

describe("compilarManual", () => {
  const secciones: SeccionManual[] = [
    {
      id: "s1",
      titulo: "Lectura",
      bloques: [
        { id: "t", tipo: "texto", texto: "La fuerza neta es $F = ma$." },
        { id: "r1", tipo: "reactivo", reactivo: { tipo: "opcion_multiple", enunciado: "¿Qué es F?", puntos: 10, opciones: ["Fuerza", "", "Masa", "Tiempo"], correctas: [0] } },
        { id: "r2", tipo: "reactivo", reactivo: { tipo: "verdadero_falso", enunciado: "m es masa", puntos: 5, respuesta: "V" } },
        { id: "vacio", tipo: "reactivo", reactivo: { tipo: "abierto", enunciado: "  ", puntos: 5 } },
      ],
    },
    {
      id: "s2",
      titulo: "Práctica",
      bloques: [
        { id: "tab", tipo: "tabla", tabla: [["m", "a"], ["2", "3"]] },
        { id: "r3", tipo: "reactivo", reactivo: { tipo: "relacion_columnas", enunciado: "Relaciona", puntos: 6, pares: [{ a: "F", b: "N" }, { a: "m", b: "kg" }, { a: "a", b: "m/s²" }] } },
        { id: "r4", tipo: "reactivo", reactivo: { tipo: "orden", enunciado: "Ordena", puntos: 4, opciones: ["uno", "dos", "tres"] } },
        { id: "r5", tipo: "reactivo", reactivo: { tipo: "seleccion_multiple", enunciado: "Vectores", puntos: 4, opciones: ["fuerza", "masa", "aceleración"], correctas: [0, 2] } },
      ],
    },
    { id: "s3", titulo: "Cierre", bloques: [{ id: "l", tipo: "liga", url: "https://phet.colorado.edu", texto: "Simulador" }] },
  ];
  const { reactivos, recursos } = compilarManual(secciones, "Newton");

  it("numera los reactivos en orden y salta los que no tienen enunciado", () => {
    expect(reactivos.map((r) => r.numero)).toEqual([1, 2, 3, 4, 5]);
    expect(reactivos.map((r) => r.tipo)).toEqual(["opcion_multiple", "verdadero_falso", "relacion_columnas", "orden", "seleccion_multiple"]);
    expect(reactivos[0].tema).toBe("Lectura");
  });

  it("el contenido previo va en un recurso encima del reactivo que sigue; el final queda sin reactivo", () => {
    expect(recursos.map((r) => r.titulo)).toEqual(["Lectura", "Práctica", "Cierre"]);
    expect(reactivos[0].recurso).toBe("m1");
    expect(reactivos[1].recurso).toBeUndefined();
    expect(reactivos[2].recurso).toBe("m2");
    expect(recursos[0].bloques?.map((b) => b.tipo)).toEqual(["titulo", "texto"]);
    expect(recursos[0].texto).toContain("$F = ma$");
    expect(recursosAlFinal(recursos, reactivos).map((r) => r.id)).toEqual(["m3"]);
    expect(recursosParaAlumno({ recursosReactivos: recursos })[2].bloques?.[1]).toMatchObject({ tipo: "liga", url: "https://phet.colorado.edu" });
  });

  it("las claves quedan en el formato que califica el código", () => {
    const [om, vf, rel, orden, sel] = reactivos;
    expect(om.opciones).toEqual(["a) Fuerza", "b) Masa", "c) Tiempo"]);
    expect(om.respuesta).toBe("a");
    expect(puntosReactivoCerrado(om, "a")).toBe(10);
    expect(vf.respuesta).toBe("V");
    expect(puntosReactivoCerrado(vf, "V")).toBe(5);
    // Relación: la columna B se revuelve y la clave sigue a cada pareja.
    const parejas = rel.respuesta.split(", ").map((p) => p.split("-"));
    parejas.forEach(([n, l]) => {
      const b = rel.columnaB!.find((x) => x.startsWith(`${l})`))!;
      expect(b.slice(3)).toBe(["N", "kg", "m/s²"][Number(n) - 1]);
    });
    expect(puntosReactivoCerrado(rel, rel.respuesta)).toBe(6);
    // Orden: las opciones se muestran revueltas y la clave las pone en el orden correcto.
    expect(orden.opciones).not.toEqual(["a) uno", "b) dos", "c) tres"]);
    const enOrden = orden.respuesta.split(", ").map((l) => orden.opciones!.find((o) => o.startsWith(`${l})`))!.slice(3));
    expect(enOrden).toEqual(["uno", "dos", "tres"]);
    expect(sel.respuesta).toBe("a, c");
    expect(puntosReactivoCerrado(sel, "a, c")).toBe(4);
  });
});

describe("llena el espacio", () => {
  it("los corchetes se vuelven espacios; las fórmulas no se tocan", () => {
    const { enunciado, respuestas } = espaciosDeTexto("El intervalo $[0, 1]$ mide [1|uno] y la capital es [ París ].");
    expect(enunciado).toBe("El intervalo $[0, 1]$ mide ________ y la capital es ________.");
    expect(respuestas).toEqual(["1 / uno", "París"]);
  });
  it("se califica por código, espacio por espacio, sin acentos ni mayúsculas y con variantes", () => {
    const r = reactivoDeManual({ tipo: "completar", enunciado: "Hierve a [100] °C y es [agua|H2O] en [París].", puntos: 3 }, 1, "");
    expect(r).toMatchObject({ tipo: "completar", espacios: 3, respuesta: "100 | agua / H2O | París" });
    expect(puntosReactivoCerrado(r, "100 | h2o | paris")).toBe(3);
    expect(puntosReactivoCerrado(r, "100,0 | vapor | Paris")).toBe(2);
    expect(puntosReactivoCerrado(r, " | | París")).toBe(1);
    // En plataforma, lo escrito en cada campo se une en el mismo formato.
    expect(respuestaComoTexto(r, { numero: 1, seleccion: ["100", "", "París"] })).toBe("100 |  | París");
    expect(respuestaComoTexto(r, { numero: 1, seleccion: ["", ""] })).toBe("");
    expect(reactivosParaAlumno({ reactivos: [r] })[0]).toMatchObject({ espacios: 3 });
    expect(JSON.stringify(reactivosParaAlumno({ reactivos: [r] }))).not.toContain("H2O");
  });
});

describe("correlación con imágenes", () => {
  const carpeta = "actividades/act1/recursos/manual";
  it("guarda solo imágenes de la actividad y arma la clave con las imágenes revueltas", () => {
    const s = normalizarSecciones(
      [
        {
          id: "s1",
          titulo: "",
          bloques: [
            {
              id: "r",
              tipo: "reactivo",
              reactivo: {
                tipo: "relacion_imagenes",
                enunciado: "Relaciona cada animal con su foto",
                puntos: 3,
                pares: [
                  { a: "Gato", b: "gato gris", archivo: `${carpeta}/gato.jpg` },
                  { a: "Perro", b: "", archivo: `${carpeta}/perro.png` },
                  { a: "Pez", b: "", archivo: "actividades/otra/recursos/manual/pez.jpg" },
                  { a: "Ave", b: "", archivo: `${carpeta}/ave.webp` },
                ],
              },
            },
            { id: "x", tipo: "reactivo", reactivo: { tipo: "si_no", enunciado: "¿Listo?", puntos: 1, respuesta: "Sí" } },
          ],
        },
      ],
      "act1",
      "plataforma",
    );
    const rm = s[0].bloques[0].reactivo!;
    expect(rm.pares?.[2].archivo).toBeUndefined();
    // Sí / No ya no está en el selector, pero lo guardado se conserva.
    expect(s[0].bloques[1].reactivo?.tipo).toBe("si_no");
    const { reactivos } = compilarManual(s);
    const r = reactivos[0];
    expect(r.columnaA).toEqual(["Gato", "Perro", "Ave"]);
    expect(r.imagenes).toHaveLength(3);
    expect(r.imagenes?.map((im) => im.archivo)).not.toEqual([`${carpeta}/gato.jpg`, `${carpeta}/perro.png`, `${carpeta}/ave.webp`]);
    // Contestar con la imagen correcta de cada elemento da todos los puntos.
    const correctas = r.columnaA!.map((_, i) => String.fromCharCode(97 + r.imagenes!.findIndex((im) => im.archivo === [`${carpeta}/gato.jpg`, `${carpeta}/perro.png`, `${carpeta}/ave.webp`][i])));
    expect(puntosReactivoCerrado(r, respuestaComoTexto(r, { numero: 1, seleccion: correctas }))).toBe(3);
    const alumno = reactivosParaAlumno({ reactivos: [r] })[0];
    expect(alumno.imagenes?.every((x) => x.startsWith("/api/archivos/actividades/act1/recursos/manual/"))).toBe(true);
    expect(JSON.stringify(alumno)).not.toContain("gato gris");
  });
});
