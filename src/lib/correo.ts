// Envío de correos (recuperar contraseña, avisos) por SMTP, sin dependencias.
// Puerto 465: TLS directo. Cualquier otro (587, 25): conexión simple y luego STARTTLS.
// Se configura con variables de entorno; nunca se guardan credenciales en el código.
import "server-only";
import crypto from "node:crypto";
import net from "node:net";
import tls from "node:tls";
import { construirMensaje } from "./correo-mensaje";

export interface ConfiguracionSmtp {
  host: string;
  puerto: number;
  usuario: string;
  contrasena: string;
  remitente: string;
}

/** Variables obligatorias que faltan en el entorno del servidor. */
export function variablesFaltantes(env: Record<string, string | undefined> = process.env): string[] {
  return (["SMTP_HOST", "SMTP_USUARIO", "SMTP_CONTRASENA"] as const).filter((v) => !env[v]?.trim());
}

export function configuracion(env: Record<string, string | undefined> = process.env): ConfiguracionSmtp | undefined {
  const host = env.SMTP_HOST?.trim();
  const usuario = env.SMTP_USUARIO?.trim();
  // Solo se quitan saltos de línea del final (un .env guardado en Windows deja "\r").
  const contrasena = env.SMTP_CONTRASENA?.replace(/[\r\n]+$/, "");
  if (!host || !usuario || !contrasena) return undefined;
  const puerto = Number(env.SMTP_PUERTO?.trim() || 465);
  return {
    host,
    puerto: Number.isInteger(puerto) && puerto > 0 ? puerto : 465,
    usuario,
    contrasena,
    remitente: env.CORREO_REMITENTE?.trim() || usuario,
  };
}

/** true si hay servidor de correo configurado. */
export function correoConfigurado(): boolean {
  return Boolean(configuracion());
}

/** Error de SMTP con el paso en que ocurrió y una explicación en español para el administrador. */
export class ErrorCorreo extends Error {
  constructor(
    message: string,
    readonly paso: string,
    readonly explicacion: string,
  ) {
    super(message);
    this.name = "ErrorCorreo";
  }
}

/** Traduce un error de red o una respuesta SMTP a algo que se pueda corregir en el .env o en hPanel. */
export function explicarError(paso: string, detalle: { codigo?: number; errno?: string; texto?: string }): string {
  const { codigo, errno, texto = "" } = detalle;
  if (errno === "ENOTFOUND" || errno === "EAI_AGAIN") return "No se encontró el servidor de correo: revisa SMTP_HOST (en Hostinger es smtp.hostinger.com).";
  if (errno === "ECONNREFUSED") return "El servidor de correo rechazó la conexión: revisa SMTP_PUERTO (465 o 587).";
  if (errno === "ETIMEDOUT" || errno === "TIEMPO") return "El servidor de correo no respondió: el puerto puede estar bloqueado por el firewall del VPS. Prueba SMTP_PUERTO=587 o abre la salida al 465.";
  if (errno === "ECONNRESET" || errno === "EPIPE") return "Se cortó la conexión: con el puerto 465 va TLS directo y con 587 va STARTTLS; revisa que SMTP_PUERTO sea uno de esos.";
  if (errno && /CERT|SSL|TLS/i.test(errno)) return "Falló el certificado del servidor de correo: revisa que SMTP_HOST sea el nombre exacto (smtp.hostinger.com).";
  if (paso === "autenticación" && (codigo === 535 || codigo === 534 || codigo === 530 || codigo === 454))
    return "Usuario o contraseña del buzón incorrectos: SMTP_USUARIO debe ser el correo completo y SMTP_CONTRASENA la del buzón en hPanel. Si la contraseña tiene el signo $, escríbela entre comillas simples en el .env.";
  if (paso === "remitente" && codigo && codigo >= 500)
    return "El servidor no acepta ese remitente: CORREO_REMITENTE debe ser el mismo buzón de SMTP_USUARIO (o quítalo).";
  if (paso === "destinatario" && codigo && codigo >= 500) return "El servidor rechazó el correo del destinatario. Revisa que la dirección exista.";
  if (codigo === 421 || codigo === 450 || codigo === 451 || codigo === 452) return "El servidor de correo está ocupado o limitó los envíos; se puede intentar de nuevo en unos minutos.";
  if (codigo === 550 || codigo === 554) return `El servidor rechazó el envío (${texto.slice(0, 120)}). Puede ser un límite de la cuenta de correo o un buzón suspendido.`;
  return `Falló el paso "${paso}" con el servidor de correo.`;
}

interface OpcionesConexion {
  /** Solo para pruebas: certificados de confianza adicionales. */
  ca?: string | Buffer;
  tiempoMs?: number;
}

/** Envía un correo de texto. Lanza ErrorCorreo si el servidor lo rechaza o no hay configuración. */
export async function enviarCorreo(para: string, asunto: string, texto: string, html?: string): Promise<void> {
  const c = configuracion();
  if (!c) {
    const falta = variablesFaltantes().join(", ");
    throw new ErrorCorreo(`Correo sin configurar (falta ${falta})`, "configuración", `Faltan en el .env del servidor: ${falta}.`);
  }
  await enviarConConfiguracion(c, para, asunto, texto, {}, html);
}

/** Lector de respuestas SMTP sobre un socket que puede cambiar (al pasar a TLS con STARTTLS). */
class Conversacion {
  private pendiente = "";
  private lineas: string[] = [];
  private avisar?: () => void;
  private fallo?: { errno: string; mensaje: string };
  socket!: net.Socket;

  constructor(private tiempoMs: number) {}

  conectar(s: net.Socket) {
    this.socket = s;
    this.pendiente = "";
    s.setTimeout(this.tiempoMs);
    s.on("data", (d: Buffer) => {
      this.pendiente += d.toString("utf8");
      const partes = this.pendiente.split("\r\n");
      this.pendiente = partes.pop() ?? "";
      this.lineas.push(...partes);
      this.avisar?.();
    });
    s.on("error", (e: NodeJS.ErrnoException) => {
      this.fallo ??= { errno: e.code ?? "ERROR", mensaje: e.message };
      this.avisar?.();
    });
    s.on("timeout", () => {
      this.fallo ??= { errno: "TIEMPO", mensaje: "tiempo de espera agotado" };
      s.destroy();
      this.avisar?.();
    });
    s.on("close", () => {
      this.fallo ??= { errno: "ECONNRESET", mensaje: "el servidor cerró la conexión" };
      this.avisar?.();
    });
  }

  /** Quita el aviso de cierre del socket simple antes de envolverlo en TLS. */
  soltar() {
    this.socket.removeAllListeners("data");
    this.socket.removeAllListeners("close");
    this.socket.removeAllListeners("timeout");
    this.socket.setTimeout(0);
  }

  enviar(linea: string) {
    this.socket.write(`${linea}\r\n`);
  }

  /** Espera la respuesta completa (la última línea es "NNN texto"); devuelve todas sus líneas. */
  async respuesta(paso: string, esperado: number): Promise<string[]> {
    const juntas: string[] = [];
    for (;;) {
      if (this.lineas.length === 0 && this.fallo) {
        const { errno, mensaje } = this.fallo;
        throw new ErrorCorreo(`SMTP (${paso}): ${mensaje}`, paso, explicarError(paso, { errno }));
      }
      while (this.lineas.length) {
        const l = this.lineas.shift()!;
        juntas.push(l);
        if (/^\d{3}(?: |$)/.test(l)) {
          const codigo = Number(l.slice(0, 3));
          if (codigo !== esperado) {
            const textoServidor = l.slice(4, 200);
            throw new ErrorCorreo(`SMTP ${codigo} (${paso}): ${textoServidor}`, paso, explicarError(paso, { codigo, texto: textoServidor }));
          }
          return juntas;
        }
      }
      await new Promise<void>((listo) => (this.avisar = listo));
      this.avisar = undefined;
    }
  }
}

/** Abre el socket y espera a que esté conectado (o falle). */
function abrir(c: ConfiguracionSmtp, conv: Conversacion, op: OpcionesConexion): Promise<void> {
  return new Promise((listo) => {
    const s =
      c.puerto === 465
        ? tls.connect({ host: c.host, port: c.puerto, servername: c.host, ca: op.ca }, () => listo())
        : net.connect({ host: c.host, port: c.puerto }, () => listo());
    conv.conectar(s);
    // Si falla antes de conectar, respuesta() lanza el error.
    s.once("error", () => listo());
    s.once("timeout", () => listo());
    s.once("close", () => listo());
  });
}

/** Pasa el socket simple a TLS (STARTTLS). */
function aTls(c: ConfiguracionSmtp, conv: Conversacion, op: OpcionesConexion): Promise<void> {
  return new Promise((listo) => {
    const simple = conv.socket;
    conv.soltar();
    const seguro = tls.connect({ socket: simple, servername: c.host, ca: op.ca }, () => listo());
    conv.conectar(seguro);
    seguro.once("error", () => listo());
  });
}

const soporta = (ehlo: string[], que: RegExp) => ehlo.some((l) => que.test(l.slice(4)));

export async function enviarConConfiguracion(
  c: ConfiguracionSmtp,
  para: string,
  asunto: string,
  texto: string,
  op: OpcionesConexion = {},
  html?: string,
): Promise<void> {
  const dominio = c.remitente.split("@")[1] || "localhost";
  const mensaje = construirMensaje({
    de: `iEureka eskola <${c.remitente}>`,
    para,
    asunto,
    texto,
    html,
    id: `<${crypto.randomBytes(12).toString("hex")}@${dominio}>`,
    fecha: new Date(),
  });

  const conv = new Conversacion(op.tiempoMs ?? 20_000);
  await abrir(c, conv, op);
  try {
    await conv.respuesta("conexión", 220);
    conv.enviar(`EHLO ${dominio}`);
    let ehlo = await conv.respuesta("saludo", 250);
    if (c.puerto !== 465) {
      if (!soporta(ehlo, /^STARTTLS\b/i))
        throw new ErrorCorreo("SMTP: el servidor no ofrece STARTTLS", "saludo", "Ese puerto no ofrece conexión cifrada: usa SMTP_PUERTO=465 o 587.");
      conv.enviar("STARTTLS");
      await conv.respuesta("STARTTLS", 220);
      await aTls(c, conv, op);
      conv.enviar(`EHLO ${dominio}`);
      ehlo = await conv.respuesta("saludo", 250);
    }
    if (soporta(ehlo, /^AUTH\b.*\bPLAIN\b/i)) {
      conv.enviar(`AUTH PLAIN ${Buffer.from(`\0${c.usuario}\0${c.contrasena}`).toString("base64")}`);
      await conv.respuesta("autenticación", 235);
    } else {
      conv.enviar("AUTH LOGIN");
      await conv.respuesta("autenticación", 334);
      conv.enviar(Buffer.from(c.usuario).toString("base64"));
      await conv.respuesta("autenticación", 334);
      conv.enviar(Buffer.from(c.contrasena).toString("base64"));
      await conv.respuesta("autenticación", 235);
    }
    conv.enviar(`MAIL FROM:<${c.remitente}>`);
    await conv.respuesta("remitente", 250);
    conv.enviar(`RCPT TO:<${para}>`);
    await conv.respuesta("destinatario", 250);
    conv.enviar("DATA");
    await conv.respuesta("envío", 354);
    conv.socket.write(`${mensaje}\r\n.\r\n`);
    await conv.respuesta("envío", 250);
    conv.enviar("QUIT");
  } finally {
    conv.socket.end();
  }
}
