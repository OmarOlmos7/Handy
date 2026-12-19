// Correo de recuperar contraseña (profesor) o clave de acceso (alumno): versión HTML con diseño
// y versión de texto simple. Sin dependencias del servidor para poder probarlo.
import type { Diccionario } from "./i18n/diccionario";
import { formato, type Idioma } from "./i18n/idiomas";

const NEGRO = "#0f172a";
const GRIS = "#475569";
const GRIS_CLARO = "#94a3b8";
const NARANJA = "#ea580c";
const AMBAR = "#f59e0b";
const AZUL = "#1d4ed8";

/** Escapa texto para meterlo en HTML. */
function h(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export interface DatosCorreoRecuperacion {
  t: Diccionario;
  idioma: Idioma;
  tipo: "profesor" | "alumno";
  nombre: string;
  enlace: string;
  /** Dirección de la app (https://dominio), para el logo y el pie. */
  base: string;
  /** Correo de ayuda que se muestra en el pie. */
  soporte?: string;
}

export function correoRecuperacion(d: DatosCorreoRecuperacion): { asunto: string; texto: string; html: string } {
  const r = d.t.recuperar;
  const c = r.correo;
  const que = r[d.tipo].que;
  const v = { nombre: d.nombre, que, enlace: d.enlace, correo: d.soporte ?? "" };
  const f = (s: string) => formato(s, v);
  const titulo = r[d.tipo].nuevaTitulo;
  const dominio = d.base.replace(/^https?:\/\//, "");

  const texto = [
    f(c.saludo),
    "",
    f(c.intro),
    "",
    `${titulo}:`,
    d.enlace,
    "",
    f(c.vigencia),
    "",
    f(c.ignorar),
    ...(d.soporte ? ["", f(c.ayuda)] : []),
    "",
    "—",
    `iEureka eskola · ${dominio}`,
    f(c.pie),
  ].join("\n");

  const ayuda = d.soporte
    ? h(c.ayuda).replace(
        h("{correo}"),
        `<a href="mailto:${h(d.soporte)}" style="color:${AZUL};text-decoration:underline;">${h(d.soporte)}</a>`,
      )
    : "";

  const html = `<!DOCTYPE html>
<html lang="${d.idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${h(r.asunto)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${h(f(c.previo))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f1f5f9;">
<tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <tr><td align="center" style="padding:0 0 20px 0;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="padding-right:10px;vertical-align:middle;"><img src="${h(d.base)}/logo.png" width="38" height="44" alt="" style="display:block;border:0;"></td>
      <td style="vertical-align:middle;font-size:26px;font-weight:700;letter-spacing:-0.3px;color:${NEGRO};">iEureka <span style="color:${NARANJA};">eskola</span></td>
    </tr></table>
  </td></tr>
  <tr><td style="background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr><td style="height:6px;line-height:6px;font-size:0;background-color:${NARANJA};background-image:linear-gradient(90deg,${AMBAR},${NARANJA});">&nbsp;</td></tr>
      <tr><td style="padding:36px 36px 8px 36px;">
        <p style="margin:0 0 6px 0;font-size:40px;line-height:44px;">🔐</p>
        <h1 style="margin:0 0 18px 0;font-size:22px;line-height:30px;font-weight:700;color:${NEGRO};">${h(titulo)}</h1>
        <p style="margin:0 0 12px 0;font-size:16px;line-height:24px;color:${NEGRO};">${h(f(c.saludo))}</p>
        <p style="margin:0 0 28px 0;font-size:16px;line-height:24px;color:${GRIS};">${h(f(c.intro))}</p>
      </td></tr>
      <tr><td align="center" style="padding:0 36px 28px 36px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td align="center" bgcolor="${NARANJA}" style="border-radius:10px;background-color:${NARANJA};background-image:linear-gradient(90deg,${AMBAR},${NARANJA});">
            <a href="${h(d.enlace)}" target="_blank" style="display:inline-block;padding:14px 32px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">${h(titulo)}</a>
          </td>
        </tr></table>
        <p style="margin:14px 0 0 0;font-size:13px;line-height:20px;color:${GRIS};">⏱ ${h(f(c.vigencia))}</p>
      </td></tr>
      <tr><td style="padding:0 36px 28px 36px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;border-radius:10px;border:1px solid #e2e8f0;">
          <tr><td style="padding:14px 16px;">
            <p style="margin:0 0 6px 0;font-size:13px;line-height:19px;color:${GRIS};">${h(f(c.alterno))}</p>
            <p style="margin:0;font-size:12px;line-height:18px;word-break:break-all;"><a href="${h(d.enlace)}" target="_blank" style="color:${AZUL};text-decoration:underline;">${h(d.enlace)}</a></p>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:0 36px 32px 36px;border-top:1px solid #f1f5f9;">
        <p style="margin:20px 0 0 0;font-size:14px;line-height:21px;color:${GRIS};">${h(f(c.ignorar))}</p>
        ${ayuda ? `<p style="margin:12px 0 0 0;font-size:14px;line-height:21px;color:${GRIS};">${ayuda}</p>` : ""}
      </td></tr>
    </table>
  </td></tr>
  <tr><td align="center" style="padding:20px 24px 0 24px;">
    <p style="margin:0 0 4px 0;font-size:13px;line-height:19px;font-weight:600;color:${GRIS};">iEureka <span style="color:${NARANJA};">eskola</span> · ${h(f(c.lema))}</p>
    <p style="margin:0 0 4px 0;font-size:12px;line-height:18px;"><a href="${h(d.base)}" target="_blank" style="color:${GRIS_CLARO};text-decoration:none;">${h(dominio)}</a></p>
    <p style="margin:8px 0 0 0;font-size:11px;line-height:17px;color:${GRIS_CLARO};">${h(f(c.pie))}</p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { asunto: r.asunto, texto, html };
}
