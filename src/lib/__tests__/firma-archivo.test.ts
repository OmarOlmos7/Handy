import { describe, expect, it } from "vitest";
import { aceptaArchivo, clasesDeAccept, contenidoDeClase, esImagen, esPdf, esTextoPlano, tipoReal } from "../firma-archivo";
import { ACEPTA_ARCHIVOS, ACEPTA_FOTOS, ACEPTA_FOTOS_PDF } from "../contenido";

const b = (...partes: (string | number[])[]) =>
  Buffer.concat(partes.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : Buffer.from(p))));

const JPG = b([0xff, 0xd8, 0xff, 0xe0, 0, 0x10], "JFIF");
const PNG = b([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const PDF = b("%PDF-1.7\n%âãÏÓ\n1 0 obj");
const DOCX = b([0x50, 0x4b, 0x03, 0x04], "....[Content_Types].xml....word/document.xml");
const XLSX = b([0x50, 0x4b, 0x03, 0x04], "....[Content_Types].xml....xl/workbook.xml");
const MP4 = b([0, 0, 0, 0x20], "ftypisom");
const EXE = b("MZ", [0x90, 0, 3, 0]);
const HTML = b("<!doctype html><script>alert(1)</script>");
const SVG = b('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>');

describe("firma de archivos", () => {
  it("reconoce el tipo real por los primeros bytes", () => {
    expect(tipoReal(JPG)).toBe("jpeg");
    expect(tipoReal(PNG)).toBe("png");
    expect(tipoReal(PDF)).toBe("pdf");
    expect(tipoReal(b("RIFF", [0, 0, 0, 0], "WEBPVP8 "))).toBe("webp");
    expect(tipoReal(b("ID3", [3, 0, 0]))).toBe("mp3");
    expect(tipoReal(b("OggS", [0, 2]))).toBe("ogg");
    expect(tipoReal(MP4)).toBe("mp4");
    expect(tipoReal(EXE)).toBeUndefined();
    expect(tipoReal(HTML)).toBeUndefined();
  });

  it("rechaza un programa, una página web o un SVG con nombre de foto", () => {
    expect(esImagen(EXE)).toBe(false);
    expect(esImagen(HTML)).toBe(false);
    expect(esImagen(SVG)).toBe(false);
    expect(esImagen(JPG)).toBe(true);
    expect(esImagen(PDF)).toBe(false);
  });

  it("exige que el contenido sea de la clase que dice su nombre", () => {
    expect(contenidoDeClase(PDF, "pdf")).toBe(true);
    expect(contenidoDeClase(JPG, "pdf")).toBe(false);
    expect(contenidoDeClase(DOCX, "word")).toBe(true);
    expect(contenidoDeClase(XLSX, "word")).toBe(false);
    expect(contenidoDeClase(XLSX, "excel")).toBe(true);
    // Un ZIP cualquiera renombrado a .docx no pasa.
    expect(contenidoDeClase(b([0x50, 0x4b, 0x03, 0x04], "virus.exe"), "word")).toBe(false);
    expect(contenidoDeClase(MP4, "video")).toBe(true);
    expect(contenidoDeClase(MP4, "audio")).toBe(true);
    expect(contenidoDeClase(EXE, "video")).toBe(false);
    expect(esPdf(PDF)).toBe(true);
  });

  it("distingue texto plano de binarios", () => {
    expect(esTextoPlano(b("Unidad 1. Números\n1.1 Enteros"))).toBe(true);
    expect(esTextoPlano(EXE)).toBe(false);
    expect(esTextoPlano(PDF)).toBe(false);
  });
});

describe("filtro del atributo accept", () => {
  it("deja pasar solo lo que el campo acepta", () => {
    expect(aceptaArchivo(ACEPTA_FOTOS, { name: "hoja.jpg", type: "image/jpeg" })).toBe(true);
    expect(aceptaArchivo(ACEPTA_FOTOS, { name: "HOJA.PNG", type: "" })).toBe(true);
    expect(aceptaArchivo(ACEPTA_FOTOS, { name: "dibujo.svg", type: "image/svg+xml" })).toBe(false);
    expect(aceptaArchivo(ACEPTA_FOTOS, { name: "tarea.pdf", type: "application/pdf" })).toBe(false);
    expect(aceptaArchivo(ACEPTA_FOTOS_PDF, { name: "tarea.pdf", type: "application/pdf" })).toBe(true);
    expect(aceptaArchivo(ACEPTA_ARCHIVOS, { name: "programa.exe", type: "application/x-msdownload" })).toBe(false);
    expect(aceptaArchivo(ACEPTA_ARCHIVOS, { name: "clase.mp4", type: "video/mp4" })).toBe(true);
    expect(aceptaArchivo("image/*", { name: "foto.heic", type: "image/heic" })).toBe(true);
    expect(aceptaArchivo("", { name: "lo-que-sea.bin" })).toBe(true);
  });

  it("los campos ya no usan comodines que dejen pasar SVG u otros formatos", () => {
    expect(ACEPTA_ARCHIVOS).not.toMatch(/\/\*/);
    expect(ACEPTA_FOTOS_PDF).not.toMatch(/\/\*/);
  });

  it("describe en palabras qué acepta cada campo", () => {
    expect(clasesDeAccept(ACEPTA_FOTOS_PDF)).toEqual(["fotos", "pdf"]);
    expect(clasesDeAccept("image/*", true)).toEqual(["camara"]);
    expect(clasesDeAccept(ACEPTA_ARCHIVOS)).toEqual(["fotos", "pdf", "word", "excel", "ppt", "audio", "video"]);
    expect(clasesDeAccept(".pdf,.docx,.txt,.md,text/plain")).toEqual(["pdf", "word", "texto"]);
  });
});
