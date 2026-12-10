import { describe, expect, it } from "vitest";
import { construirMensaje } from "../correo-mensaje";
import { correoRecuperacion } from "../correo-recuperacion";
import { diccionarioDe } from "../i18n/diccionario";
import { idiomaDeCorreo } from "../i18n/idiomas";

const datos = {
  tipo: "profesor" as const,
  nombre: "Laura",
  enlace: "https://ieureka-grader.com/restablecer?t=abc&volver=%2Fx",
  base: "https://ieureka-grader.com",
  soporte: "support@ieureka-grader.com",
};

describe("idioma del correo de recuperación", () => {
  it("sigue al país de la IP y usa español si no se reconoce", () => {
    expect(idiomaDeCorreo({ pais: "MX", acceptLanguage: "en-US,en;q=0.9" })).toBe("es");
    expect(idiomaDeCorreo({ pais: "BR" })).toBe("pt");
    expect(idiomaDeCorreo({ pais: "US" })).toBe("en");
    expect(idiomaDeCorreo({ pais: "JP" })).toBe("ja");
    expect(idiomaDeCorreo({})).toBe("es");
    expect(idiomaDeCorreo({ pais: "ZZ", acceptLanguage: "en" })).toBe("es");
  });
});

describe("correo de recuperación", () => {
  it("arma HTML con botón, enlace escapado y texto simple en español", () => {
    const c = correoRecuperacion({ ...datos, t: diccionarioDe("es"), idioma: "es" });
    expect(c.asunto).toBe("Recupera tu acceso a iEureka eskola");
    expect(c.html).toContain('lang="es"');
    expect(c.html).toContain('href="https://ieureka-grader.com/restablecer?t=abc&amp;volver=%2Fx"');
    expect(c.html).toContain("Crea una nueva contraseña");
    expect(c.html).toContain("https://ieureka-grader.com/logo.png");
    expect(c.html).toContain('href="mailto:support@ieureka-grader.com"');
    expect(c.html).not.toMatch(/\{(nombre|que|correo|enlace)\}/);
    expect(c.texto).toContain("Hola, Laura:");
    expect(c.texto).toContain(datos.enlace);
    expect(c.texto).toContain("support@ieureka-grader.com");
  });

  it("escapa el nombre y usa la palabra del alumno", () => {
    const c = correoRecuperacion({ ...datos, nombre: "<b>Ana</b>", tipo: "alumno", t: diccionarioDe("es"), idioma: "es" });
    expect(c.html).toContain("&lt;b&gt;Ana&lt;/b&gt;");
    expect(c.html).toContain("clave de acceso");
  });

  it("sale en el idioma pedido sin marcadores sueltos", () => {
    for (const idioma of ["en", "fr", "de", "pt", "ja", "zh"] as const) {
      const c = correoRecuperacion({ ...datos, t: diccionarioDe(idioma), idioma });
      expect(c.html).not.toMatch(/\{(nombre|que|correo|enlace)\}/);
      expect(c.texto).not.toMatch(/\{(nombre|que|correo|enlace)\}/);
    }
  });

  it("va como multipart/alternative con texto y HTML", () => {
    const c = correoRecuperacion({ ...datos, t: diccionarioDe("es"), idioma: "es" });
    const m = construirMensaje({ de: "iEureka eskola <support@ieureka-grader.com>", para: "laura@escuela.mx", asunto: c.asunto, texto: c.texto, html: c.html, id: "<x1@ieureka-grader.com>", fecha: new Date(0) });
    const limite = /boundary="([^"]+)"/.exec(m)![1];
    expect(m).toContain("Content-Type: multipart/alternative");
    expect(m).toContain("Content-Type: text/plain; charset=UTF-8");
    expect(m).toContain("Content-Type: text/html; charset=UTF-8");
    expect(m.trimEnd().endsWith(`--${limite}--`)).toBe(true);
    expect(m.split("\r\n").every((l) => l.length <= 998)).toBe(true);
  });
});
