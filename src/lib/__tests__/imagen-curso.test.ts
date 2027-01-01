import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { COLORES, degradadoCurso } from "../colores";

vi.mock("server-only", () => ({}));
const { ALTO_IMAGEN_CURSO, ANCHO_IMAGEN_CURSO, normalizarImagenCurso, rutaImagenCurso } = await import("../imagen-curso");

describe("degradadoCurso", () => {
  it("va del claro al oscuro del color elegido", () => {
    const verde = COLORES.find((c) => c.clave === "verde")!;
    const fondo = degradadoCurso("verde");
    expect(fondo).toContain(verde.degradado[0]);
    expect(fondo.indexOf(verde.degradado[0])).toBeLessThan(fondo.indexOf(verde.degradado[2]));
  });
  it("sin color usa grises y con imagen es semitransparente", () => {
    expect(degradadoCurso(undefined)).toContain("#94a3b8");
    expect(degradadoCurso("azul", true)).toMatch(/#[0-9a-f]{6}[0-9a-f]{2}/);
  });
  it("cada color de la paleta trae su degradado", () => {
    for (const c of COLORES) expect(c.degradado.every((h) => /^#[0-9a-f]{6}$/.test(h))).toBe(true);
  });
});

describe("normalizarImagenCurso", () => {
  it("recorta a la franja de la tarjeta en WebP", async () => {
    const png = await sharp({ create: { width: 400, height: 400, channels: 3, background: "#ff0000" } }).png().toBuffer();
    const meta = await sharp(await normalizarImagenCurso(png)).metadata();
    expect(meta.format).toBe("webp");
    expect([meta.width, meta.height]).toEqual([ANCHO_IMAGEN_CURSO, ALTO_IMAGEN_CURSO]);
  });
  it("rechaza archivos que no son imagen", async () => {
    await expect(normalizarImagenCurso(Buffer.from("hola, no soy imagen"))).rejects.toThrow();
  });
  it("guarda la imagen en la carpeta del curso", () => {
    expect(rutaImagenCurso("fis-3b")).toBe("grupos/fis-3b/imagen.webp");
  });
});
