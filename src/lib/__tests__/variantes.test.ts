import { describe, expect, it } from "vitest";
import { bandera, leerVariante, nombreVariante, partesVariante, valorVariante, varianteInicial } from "../i18n/variantes";

describe("variantes del idioma de la actividad", () => {
  it("arma la bandera del país", () => {
    expect(bandera("MX")).toBe("🇲🇽");
    expect(bandera("ar")).toBe("🇦🇷");
    expect(bandera("x")).toBe("");
  });

  it("nombra la variante en su idioma", () => {
    expect(nombreVariante("es", "MX")).toBe("Español (México)");
    expect(nombreVariante("es", "AR")).toBe("Español (Argentina)");
    expect(nombreVariante("ja", "JP")).toBe("日本語");
  });

  it("preselecciona el país del profesor si habla ese idioma", () => {
    expect(varianteInicial("es", "AR")).toBe("AR");
    expect(varianteInicial("es", "es")).toBe("ES");
    expect(varianteInicial("es", "US")).toBe("MX");
    expect(varianteInicial("es")).toBe("MX");
    expect(varianteInicial("en", "GB")).toBe("GB");
  });

  it("solo acepta países de ese idioma", () => {
    expect(leerVariante("ar", "es")).toBe("AR");
    expect(leerVariante("BR", "es")).toBeUndefined();
    expect(leerVariante("MX", undefined)).toBeUndefined();
  });

  it("lee el valor del selector", () => {
    expect(partesVariante(valorVariante("es", "ES"))).toEqual({ idioma: "es", pais: "ES" });
  });
});
