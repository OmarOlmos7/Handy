// Variantes regionales de los idiomas de la actividad (Español de México, de España, de Argentina…),
// con la bandera del país. Funciones puras para poder probarlas.
import { LOCALE, NOMBRE_IDIOMA, type Idioma } from "./idiomas";

/** Países de cada idioma que se ofrecen en "Idioma de la actividad"; el primero es el predeterminado. */
export const VARIANTES: Record<Idioma, string[]> = {
  es: ["MX", "ES", "AR", "CO", "CL", "PE", "VE", "EC", "GT", "CU", "BO", "DO", "HN", "PY", "SV", "NI", "CR", "PA", "UY", "PR"],
  en: ["US", "GB", "CA", "AU", "IN"],
  fr: ["FR", "CA", "BE", "CH"],
  de: ["DE", "AT", "CH"],
  ja: ["JP"],
  pt: ["BR", "PT"],
  zh: ["CN", "TW", "HK"],
};

/** Bandera del país (emoji con las dos letras regionales; "MX" → 🇲🇽). */
export function bandera(pais: string): string {
  const cc = pais.toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return "";
  return String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/**
 * Nombre de cada país de las variantes, en el idioma de la variante. Fijo (y no con
 * Intl.DisplayNames) para que el servidor y el navegador escriban exactamente lo mismo.
 */
const PAISES: Record<Idioma, Record<string, string>> = {
  es: {
    MX: "México", ES: "España", AR: "Argentina", CO: "Colombia", CL: "Chile", PE: "Perú", VE: "Venezuela", EC: "Ecuador",
    GT: "Guatemala", CU: "Cuba", BO: "Bolivia", DO: "República Dominicana", HN: "Honduras", PY: "Paraguay", SV: "El Salvador",
    NI: "Nicaragua", CR: "Costa Rica", PA: "Panamá", UY: "Uruguay", PR: "Puerto Rico",
  },
  en: { US: "United States", GB: "United Kingdom", CA: "Canada", AU: "Australia", IN: "India" },
  fr: { FR: "France", CA: "Canada", BE: "Belgique", CH: "Suisse" },
  de: { DE: "Deutschland", AT: "Österreich", CH: "Schweiz" },
  ja: { JP: "日本" },
  pt: { BR: "Brasil", PT: "Portugal" },
  zh: { CN: "中国大陆", TW: "台湾", HK: "香港" },
};

/** Nombre del país en el idioma indicado ("AR" en español → "Argentina"). */
export function nombrePais(pais: string, idioma: Idioma): string {
  const cc = pais.toUpperCase();
  const fijo = PAISES[idioma][cc];
  if (fijo) return fijo;
  try {
    return new Intl.DisplayNames([LOCALE[idioma]], { type: "region" }).of(cc) ?? cc;
  } catch {
    return cc;
  }
}

/** "Español (México)", "English (United Kingdom)"… en el propio idioma. */
export function nombreVariante(idioma: Idioma, pais: string): string {
  return VARIANTES[idioma].length > 1 ? `${NOMBRE_IDIOMA[idioma]} (${nombrePais(pais, idioma)})` : NOMBRE_IDIOMA[idioma];
}

/** Variante con la que arranca el selector: la del país del profesor si habla ese idioma; si no, la primera. */
export function varianteInicial(idioma: Idioma, pais?: string): string {
  const cc = pais?.toUpperCase();
  return cc && VARIANTES[idioma].includes(cc) ? cc : VARIANTES[idioma][0];
}

/** País de la variante si es válido para ese idioma; undefined si no. */
export function leerVariante(valor: unknown, idioma: Idioma | undefined): string | undefined {
  if (!idioma || typeof valor !== "string") return undefined;
  const cc = valor.trim().toUpperCase();
  return VARIANTES[idioma].includes(cc) ? cc : undefined;
}

/** Valor del selector ("es-MX") y su lectura. */
export const valorVariante = (idioma: Idioma, pais: string) => `${idioma}-${pais}`;
export function partesVariante(valor: string): { idioma: string; pais: string } {
  const [idioma = "", pais = ""] = valor.split("-");
  return { idioma, pais };
}
