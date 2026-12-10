import { execFileSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import tls from "node:tls";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { ErrorCorreo, configuracion, enviarConConfiguracion, variablesFaltantes } = await import("../correo");

// Certificado autofirmado para "localhost", solo para la prueba.
let llave = "";
let cert = "";
beforeAll(() => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "smtp-"));
  execFileSync("openssl", [
    "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost",
    "-addext", "subjectAltName=DNS:localhost", "-keyout", path.join(dir, "k.pem"), "-out", path.join(dir, "c.pem"),
  ], { stdio: "ignore" });
  llave = fs.readFileSync(path.join(dir, "k.pem"), "utf8");
  cert = fs.readFileSync(path.join(dir, "c.pem"), "utf8");
});

interface Registro { comandos: string[]; datos: string }
const servidores: net.Server[] = [];
afterAll(() => servidores.forEach((s) => s.close()));

/** Servidor SMTP mínimo. modo "tls": TLS directo; "starttls": simple y luego STARTTLS. */
function servidorSmtp(modo: "tls" | "starttls", { contrasena = "secreta", auth = "AUTH PLAIN LOGIN" } = {}) {
  const reg: Registro = { comandos: [], datos: "" };
  const atender = (s: net.Socket, cifrado: boolean, saludar: boolean) => {
    let buf = "";
    let enDatos = false;
    let paso = "";
    if (saludar) s.write("220 prueba ESMTP\r\n");
    s.on("data", (d) => {
      buf += d.toString();
      let i;
      while ((i = buf.indexOf("\r\n")) >= 0) {
        const l = buf.slice(0, i);
        buf = buf.slice(i + 2);
        if (enDatos) {
          if (l === ".") {
            enDatos = false;
            s.write("250 OK encolado\r\n");
          } else reg.datos += l + "\n";
          continue;
        }
        reg.comandos.push(l);
        if (paso === "usuario") { paso = "clave"; s.write("334 UGFzc3dvcmQ6\r\n"); continue; }
        if (paso === "clave") {
          paso = "";
          s.write(Buffer.from(l, "base64").toString() === contrasena ? "235 OK\r\n" : "535 5.7.8 Error: authentication failed\r\n");
          continue;
        }
        if (/^EHLO/.test(l)) s.write(`250-prueba\r\n${!cifrado ? "250-STARTTLS\r\n" : ""}250-${auth}\r\n250 8BITMIME\r\n`);
        else if (l === "STARTTLS") {
          s.write("220 listo\r\n");
          s.removeAllListeners("data");
          const t = new tls.TLSSocket(s, { isServer: true, key: llave, cert });
          atender(t, true, false);
          return;
        } else if (l.startsWith("AUTH PLAIN ")) {
          const [, , clave] = Buffer.from(l.slice(11), "base64").toString().split("\0");
          s.write(clave === contrasena ? "235 OK\r\n" : "535 5.7.8 Error: authentication failed\r\n");
        } else if (l === "AUTH LOGIN") { paso = "usuario"; s.write("334 VXNlcm5hbWU6\r\n"); }
        else if (l.startsWith("MAIL FROM") || l.startsWith("RCPT TO")) s.write("250 OK\r\n");
        else if (l === "DATA") { enDatos = true; s.write("354 adelante\r\n"); }
        else if (l === "QUIT") { s.write("221 adios\r\n"); s.end(); }
        else s.write("500 ?\r\n");
      }
    });
    s.on("error", () => {});
  };
  const srv = modo === "tls" ? tls.createServer({ key: llave, cert }, (s) => atender(s, true, true)) : net.createServer((s) => atender(s, false, true));
  servidores.push(srv);
  return new Promise<{ puerto: number; reg: Registro }>((listo) =>
    srv.listen(0, "127.0.0.1", () => listo({ puerto: (srv.address() as net.AddressInfo).port, reg })),
  );
}

const base = { host: "localhost", usuario: "no-responder@ieureka-grader.com", contrasena: "secreta", remitente: "no-responder@ieureka-grader.com" };

describe("envío SMTP", () => {
  it("lee la configuración del entorno y dice qué falta", () => {
    expect(variablesFaltantes({ SMTP_HOST: "smtp.hostinger.com" })).toEqual(["SMTP_USUARIO", "SMTP_CONTRASENA"]);
    expect(configuracion({ SMTP_HOST: " smtp.hostinger.com ", SMTP_USUARIO: "a@b.mx", SMTP_CONTRASENA: "x$y\r" })).toEqual({
      host: "smtp.hostinger.com", puerto: 465, usuario: "a@b.mx", contrasena: "x$y", remitente: "a@b.mx",
    });
    expect(configuracion({ SMTP_HOST: "h", SMTP_USUARIO: "a@b.mx", SMTP_CONTRASENA: "x", SMTP_PUERTO: "587" })?.puerto).toBe(587);
  });

  it("envía con TLS directo (465) usando AUTH PLAIN", async () => {
    // El cliente usa TLS directo solo con el puerto 465; aquí se simula con un servidor TLS en otro puerto.
    const { puerto, reg } = await servidorSmtp("tls");
    const original = tls.connect;
    const espia = vi.spyOn(tls, "connect").mockImplementation(((o: tls.ConnectionOptions, cb?: () => void) =>
      original({ ...o, port: o.port === 465 ? puerto : o.port, host: "127.0.0.1" }, cb)) as typeof tls.connect);
    await enviarConConfiguracion({ ...base, puerto: 465 }, "ana@escuela.mx", "Recupera tu contraseña", "Hola", { ca: cert });
    espia.mockRestore();
    expect(reg.comandos.some((c) => c.startsWith("AUTH PLAIN"))).toBe(true);
    expect(reg.comandos).toContain("RCPT TO:<ana@escuela.mx>");
    expect(reg.datos).toContain("To: <ana@escuela.mx>");
  });

  it("envía con STARTTLS (587) y AUTH LOGIN cuando no hay PLAIN", async () => {
    const { puerto, reg } = await servidorSmtp("starttls", { auth: "AUTH LOGIN" });
    await enviarConConfiguracion({ ...base, puerto }, "ana@escuela.mx", "Asunto", "Hola", { ca: cert });
    expect(reg.comandos).toContain("STARTTLS");
    expect(reg.comandos.filter((c) => c.startsWith("EHLO"))).toHaveLength(2);
    expect(reg.comandos).toContain("AUTH LOGIN");
    expect(reg.datos).toContain("Subject: Asunto");
  });

  it("explica la contraseña equivocada", async () => {
    const { puerto } = await servidorSmtp("starttls");
    const e = await enviarConConfiguracion({ ...base, puerto, contrasena: "mala" }, "ana@escuela.mx", "A", "B", { ca: cert }).catch((x) => x);
    expect(e).toBeInstanceOf(ErrorCorreo);
    expect(e.paso).toBe("autenticación");
    expect(e.message).toContain("535");
    expect(e.explicacion).toMatch(/contraseña del buzón/);
  });

  it("explica la conexión rechazada", async () => {
    const libre = await new Promise<number>((r) => {
      const s = net.createServer().listen(0, "127.0.0.1", () => {
        const p = (s.address() as net.AddressInfo).port;
        s.close(() => r(p));
      });
    });
    const e = await enviarConConfiguracion({ ...base, host: "127.0.0.1", puerto: libre }, "a@b.mx", "A", "B").catch((x) => x);
    expect(e).toBeInstanceOf(ErrorCorreo);
    expect(e.explicacion).toMatch(/SMTP_PUERTO/);
  });
});
