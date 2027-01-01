import { describe, expect, it } from "vitest";
import { CIUDADES_CLIMA, ciudadPorId, distanciaKm, zonaMetropolitana } from "../ciudades-clima";

describe("zonas metropolitanas del clima", () => {
  it("junta los municipios de Monterrey en Monterrey", () => {
    // García, Apodaca, San Pedro Garza García, Escobedo, Guadalupe, Santa Catarina.
    for (const [lat, lon] of [
      [25.8086, -100.5853],
      [25.7817, -100.1886],
      [25.6573, -100.4028],
      [25.7973, -100.3191],
      [25.6775, -100.2597],
      [25.6733, -100.4583],
    ]) {
      expect(zonaMetropolitana(lat, lon)?.nombre).toBe("Monterrey");
    }
  });

  it("no confunde ciudades cercanas ni inventa zonas", () => {
    expect(zonaMetropolitana(25.4232, -100.9925)?.nombre).toBe("Saltillo");
    expect(zonaMetropolitana(20.7214, -103.3918)?.nombre).toBe("Guadalajara"); // Zapopan
    expect(zonaMetropolitana(19.6012, -99.0505)?.nombre).toBe("Ciudad de México"); // Ecatepec
    expect(zonaMetropolitana(19.2826, -99.6557)?.nombre).toBe("Toluca");
    expect(zonaMetropolitana(37.386, -122.0838)).toBeUndefined(); // Mountain View
    expect(zonaMetropolitana(27.0, -101.0)).toBeUndefined(); // en medio de Coahuila
  });

  it("distancia y catálogo", () => {
    expect(distanciaKm(25.6866, -100.3161, 25.6866, -100.3161)).toBe(0);
    expect(Math.round(distanciaKm(25.6866, -100.3161, 25.4232, -100.9925))).toBeGreaterThan(70);
    expect(new Set(CIUDADES_CLIMA.map((c) => c.id)).size).toBe(CIUDADES_CLIMA.length);
    expect(ciudadPorId("monterrey")?.nombre).toBe("Monterrey");
    expect(ciudadPorId("x")).toBeUndefined();
    expect(ciudadPorId(undefined)).toBeUndefined();
  });
});
