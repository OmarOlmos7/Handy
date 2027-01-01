// Ciudades del clima del encabezado. Sin E/S: lo usan /api/clima, el selector y las pruebas.
//
// La base de IP gratuita ubica la conexión en el municipio donde el proveedor de internet tiene su
// equipo, no donde está la persona (en Monterrey sale "García", "Apodaca" o "San Nicolás"). Para
// que el encabezado diga la ciudad que la gente reconoce, cada zona metropolitana se junta en su
// ciudad principal, con las coordenadas de su centro. Además, cada quien puede fijar su ciudad
// en el encabezado o en Configuración (cookie de este navegador).

export interface CiudadClima {
  id: string;
  nombre: string;
  lat: number;
  lon: number;
  /** Kilómetros alrededor del centro que cuentan como la zona metropolitana. */
  radioKm: number;
}

/** Cookie donde el navegador recuerda la ciudad elegida (sin cookie = automática por IP). */
export const COOKIE_CIUDAD_CLIMA = "ciudad-clima";

// Zonas metropolitanas de México (centro y radio aproximados).
export const CIUDADES_CLIMA: readonly CiudadClima[] = [
  { id: "acapulco", nombre: "Acapulco", lat: 16.8531, lon: -99.8237, radioKm: 20 },
  { id: "aguascalientes", nombre: "Aguascalientes", lat: 21.8853, lon: -102.2916, radioKm: 15 },
  { id: "campeche", nombre: "Campeche", lat: 19.8301, lon: -90.5349, radioKm: 12 },
  { id: "cancun", nombre: "Cancún", lat: 21.1619, lon: -86.8515, radioKm: 20 },
  { id: "celaya", nombre: "Celaya", lat: 20.5235, lon: -100.8157, radioKm: 12 },
  { id: "chetumal", nombre: "Chetumal", lat: 18.5001, lon: -88.2961, radioKm: 12 },
  { id: "chihuahua", nombre: "Chihuahua", lat: 28.632, lon: -106.0691, radioKm: 20 },
  { id: "chilpancingo", nombre: "Chilpancingo", lat: 17.5515, lon: -99.5006, radioKm: 10 },
  { id: "cdmx", nombre: "Ciudad de México", lat: 19.4326, lon: -99.1332, radioKm: 35 },
  { id: "ciudad-juarez", nombre: "Ciudad Juárez", lat: 31.6904, lon: -106.4245, radioKm: 20 },
  { id: "ciudad-obregon", nombre: "Ciudad Obregón", lat: 27.4864, lon: -109.9408, radioKm: 12 },
  { id: "ciudad-victoria", nombre: "Ciudad Victoria", lat: 23.7369, lon: -99.1411, radioKm: 12 },
  { id: "colima", nombre: "Colima", lat: 19.2433, lon: -103.725, radioKm: 12 },
  { id: "cuernavaca", nombre: "Cuernavaca", lat: 18.9242, lon: -99.2216, radioKm: 15 },
  { id: "culiacan", nombre: "Culiacán", lat: 24.8091, lon: -107.394, radioKm: 20 },
  { id: "durango", nombre: "Durango", lat: 24.0277, lon: -104.6532, radioKm: 15 },
  { id: "ensenada", nombre: "Ensenada", lat: 31.8667, lon: -116.5964, radioKm: 15 },
  { id: "guadalajara", nombre: "Guadalajara", lat: 20.6597, lon: -103.3496, radioKm: 30 },
  { id: "hermosillo", nombre: "Hermosillo", lat: 29.0729, lon: -110.9559, radioKm: 20 },
  { id: "irapuato", nombre: "Irapuato", lat: 20.6767, lon: -101.3563, radioKm: 12 },
  { id: "la-paz", nombre: "La Paz", lat: 24.1426, lon: -110.3128, radioKm: 15 },
  { id: "leon", nombre: "León", lat: 21.125, lon: -101.686, radioKm: 20 },
  { id: "los-mochis", nombre: "Los Mochis", lat: 25.7904, lon: -108.9858, radioKm: 12 },
  { id: "matamoros", nombre: "Matamoros", lat: 25.8697, lon: -97.5028, radioKm: 15 },
  { id: "mazatlan", nombre: "Mazatlán", lat: 23.2494, lon: -106.4111, radioKm: 15 },
  { id: "merida", nombre: "Mérida", lat: 20.9674, lon: -89.5926, radioKm: 20 },
  { id: "mexicali", nombre: "Mexicali", lat: 32.6245, lon: -115.4523, radioKm: 20 },
  { id: "monclova", nombre: "Monclova", lat: 26.9089, lon: -101.4215, radioKm: 12 },
  { id: "monterrey", nombre: "Monterrey", lat: 25.6866, lon: -100.3161, radioKm: 40 },
  { id: "morelia", nombre: "Morelia", lat: 19.706, lon: -101.195, radioKm: 15 },
  { id: "nuevo-laredo", nombre: "Nuevo Laredo", lat: 27.4779, lon: -99.5496, radioKm: 15 },
  { id: "oaxaca", nombre: "Oaxaca", lat: 17.0732, lon: -96.7266, radioKm: 15 },
  { id: "pachuca", nombre: "Pachuca", lat: 20.1011, lon: -98.7591, radioKm: 15 },
  { id: "puebla", nombre: "Puebla", lat: 19.0414, lon: -98.2063, radioKm: 20 },
  { id: "puerto-vallarta", nombre: "Puerto Vallarta", lat: 20.6534, lon: -105.2253, radioKm: 15 },
  { id: "queretaro", nombre: "Querétaro", lat: 20.5888, lon: -100.3899, radioKm: 20 },
  { id: "reynosa", nombre: "Reynosa", lat: 26.0508, lon: -98.2979, radioKm: 15 },
  { id: "saltillo", nombre: "Saltillo", lat: 25.4232, lon: -100.9925, radioKm: 20 },
  { id: "san-luis-potosi", nombre: "San Luis Potosí", lat: 22.1565, lon: -100.9855, radioKm: 15 },
  { id: "tampico", nombre: "Tampico", lat: 22.2331, lon: -97.8611, radioKm: 20 },
  { id: "tepic", nombre: "Tepic", lat: 21.5042, lon: -104.8946, radioKm: 12 },
  { id: "tijuana", nombre: "Tijuana", lat: 32.5149, lon: -117.0382, radioKm: 25 },
  { id: "tlaxcala", nombre: "Tlaxcala", lat: 19.3139, lon: -98.2404, radioKm: 10 },
  { id: "toluca", nombre: "Toluca", lat: 19.2826, lon: -99.6557, radioKm: 20 },
  { id: "torreon", nombre: "Torreón", lat: 25.5428, lon: -103.4068, radioKm: 20 },
  { id: "tuxtla", nombre: "Tuxtla Gutiérrez", lat: 16.7516, lon: -93.1029, radioKm: 15 },
  { id: "veracruz", nombre: "Veracruz", lat: 19.1738, lon: -96.1342, radioKm: 15 },
  { id: "villahermosa", nombre: "Villahermosa", lat: 17.9892, lon: -92.9475, radioKm: 15 },
  { id: "xalapa", nombre: "Xalapa", lat: 19.5438, lon: -96.9102, radioKm: 15 },
  { id: "zacatecas", nombre: "Zacatecas", lat: 22.7709, lon: -102.5833, radioKm: 12 },
];

export function ciudadPorId(id: unknown): CiudadClima | undefined {
  return typeof id === "string" ? CIUDADES_CLIMA.find((c) => c.id === id) : undefined;
}

/** Distancia en km entre dos puntos (fórmula del haversine). */
export function distanciaKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

/** Zona metropolitana que contiene ese punto (la de centro más cercano), o undefined. */
export function zonaMetropolitana(lat: number, lon: number): CiudadClima | undefined {
  let mejor: CiudadClima | undefined;
  let mejorKm = Infinity;
  for (const c of CIUDADES_CLIMA) {
    const km = distanciaKm(lat, lon, c.lat, c.lon);
    if (km <= c.radioKm && km < mejorKm) {
      mejor = c;
      mejorKm = km;
    }
  }
  return mejor;
}
