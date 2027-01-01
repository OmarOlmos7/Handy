"use server";

import { agregarCursoDemo } from "@/lib/curso-demo";
import { crearHerramientasDemo } from "@/lib/curso-demo-servidor";
import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { correosAdmin, creditosDe, movimientoAjuste, tipoDeProfesor } from "@/lib/admin";
import { borrarCarpeta } from "@/lib/almacen";
import { correoValido, cuentaAlumnoPorCorreo, hashContrasena, normalizarCorreo, normalizarMatricula } from "@/lib/cuentas";
import {
  MAX_CREDITOS,
  creditosPrueba,
  diferenciaSaldo,
  eliminarCuentaAlumno,
  eliminarProfesor,
  leerCreditos,
  movimientoPrueba,
  type ResultadoBaja,
} from "@/lib/cuentas-admin";
import { LARGO_MINIMO_CLAVE } from "@/lib/cuentas-alumno";
import { ErrorCorreo, enviarCorreo } from "@/lib/correo";
import { modificar } from "@/lib/almacen";
import { reanudarEvaluaciones } from "@/lib/reanudar-evaluaciones";
import { requerirAdmin } from "@/lib/sesion";

/** Suma o resta créditos a un profesor (cortesía, corrección o devolución). Solo administradores. */
export async function ajustarCreditos(form: FormData) {
  const admin = await requerirAdmin();
  const profesorId = String(form.get("profesor") ?? "");
  const cantidad = Math.trunc(Number(form.get("cantidad")));
  const motivo = String(form.get("motivo") ?? "");
  if (!Number.isFinite(cantidad) || cantidad === 0 || Math.abs(cantidad) > 100_000) {
    redirect(`/admin?aviso=${encodeURIComponent("Escribe una cantidad distinta de cero (usa negativo para restar).")}#creditos`);
  }
  const nombre = modificar((db) => {
    const p = db.profesores.find((x) => x.id === profesorId);
    if (!p) return undefined;
    db.movimientos.unshift(movimientoAjuste(profesorId, cantidad, `${motivo.trim() || "sin motivo"} (por ${admin.correo})`));
    return p.nombre;
  });
  // Con saldo nuevo, las evaluaciones que esperaban créditos se terminan solas.
  if (nombre && cantidad > 0) after(() => reanudarEvaluaciones(profesorId).catch((e) => console.error("[evaluaciones] Reanudar", e)));
  const aviso = nombre ? `Se ${cantidad > 0 ? "sumaron" : "restaron"} ${Math.abs(cantidad)} créditos a ${nombre}.` : "No se encontró al profesor.";
  redirect(`/admin?aviso=${encodeURIComponent(aviso)}#creditos`);
}

/** Manda un correo de prueba al administrador y dice exactamente en qué paso falla el SMTP. */
export async function probarCorreo() {
  const admin = await requerirAdmin();
  let aviso: string;
  try {
    await enviarCorreo(
      admin.correo,
      "Prueba de correo de iEureka eskola",
      `Hola, ${admin.nombre.split(" ")[0] || admin.nombre}:\n\nEste es un correo de prueba enviado desde Administración. Si lo recibiste, el envío de correos (recuperar contraseña y avisos) funciona.\n`,
    );
    aviso = `Correo de prueba enviado a ${admin.correo}. Revisa también la carpeta de spam.`;
  } catch (e) {
    const detalle = e instanceof Error ? e.message : String(e);
    console.error("[correo] Prueba fallida:", detalle);
    aviso = e instanceof ErrorCorreo ? `No se pudo enviar: ${e.explicacion} (Detalle: ${detalle})` : `No se pudo enviar: ${detalle}`;
  }
  redirect(`/admin?correo=${encodeURIComponent(aviso)}#correo`);
}

// ---------- Apartado "Cuentas" ----------

/** Regresa a Cuentas con un aviso (y el periodo que se estaba viendo). */
function aCuentas(aviso: string, form: FormData, ancla = ""): never {
  const periodo = String(form.get("periodo") ?? "");
  const q = new URLSearchParams({ aviso });
  if (periodo) q.set("periodo", periodo);
  revalidatePath("/admin", "layout");
  redirect(`/admin/cuentas?${q}${ancla}`);
}

/** Fija los créditos de prueba (experimentación) que recibe cada profesor nuevo. */
export async function fijarCreditosPrueba(form: FormData) {
  await requerirAdmin();
  const n = leerCreditos(form.get("creditos"));
  if (n === undefined) aCuentas(`Escribe un número entero de 0 a ${MAX_CREDITOS.toLocaleString("es-MX")}.`, form, "#prueba");
  modificar((db) => {
    db.plataforma = { ...db.plataforma, creditosPrueba: n };
  });
  aCuentas(`Listo: cada profesor nuevo recibirá ${n} créditos de prueba.`, form, "#prueba");
}

/** Fija el saldo exacto de una cuenta o le suma créditos. Queda como ajuste en sus movimientos. */
export async function creditosDeCuenta(form: FormData) {
  const admin = await requerirAdmin();
  const profesorId = String(form.get("profesor") ?? "");
  const modo = form.get("modo") === "sumar" ? "sumar" : "fijar";
  const n = leerCreditos(form.get("creditos"));
  if (n === undefined || (modo === "sumar" && n === 0)) {
    aCuentas(modo === "sumar" ? "Escribe cuántos créditos sumar (mayor que cero)." : "Escribe el saldo nuevo (entero, 0 o más).", form, "#cuentas");
  }
  const r = modificar((db) => {
    const p = db.profesores.find((x) => x.id === profesorId);
    if (!p) return undefined;
    const cambio = modo === "sumar" ? n : diferenciaSaldo(creditosDe(db, p.id).saldo, n);
    if (cambio !== 0) {
      const motivo = `${modo === "sumar" ? "Créditos de prueba" : `Saldo fijado en ${n}`} (por ${admin.correo})`;
      db.movimientos.unshift({ ...movimientoAjuste(p.id, 0, motivo), cantidad: cambio });
    }
    return { nombre: p.nombre, cambio };
  });
  if (!r) aCuentas("No se encontró la cuenta.", form, "#cuentas");
  if (r.cambio > 0) after(() => reanudarEvaluaciones(profesorId).catch((e) => console.error("[evaluaciones] Reanudar", e)));
  aCuentas(
    r.cambio === 0
      ? `${r.nombre} ya tenía ${n} créditos.`
      : modo === "sumar"
        ? `Se sumaron ${n} créditos a ${r.nombre}.`
        : `El saldo de ${r.nombre} quedó en ${n} créditos.`,
    form,
    "#cuentas",
  );
}

/** Da de alta una cuenta de profesor o de alumno con una contraseña temporal que fija el administrador. */
export async function crearUsuario(form: FormData) {
  await requerirAdmin();
  const tipo = form.get("tipo") === "alumno" ? "alumno" : "profesor";
  const nombre = String(form.get("nombre") ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const correo = normalizarCorreo(String(form.get("correo") ?? ""));
  const clave = String(form.get("clave") ?? "");
  const minimo = tipo === "profesor" ? 8 : LARGO_MINIMO_CLAVE;
  if (nombre.length < 3) aCuentas("Escribe el nombre completo (3 letras o más).", form, "#alta");
  if (!correoValido(correo)) aCuentas("El correo no es válido.", form, "#alta");
  if (clave.length < minimo) aCuentas(`La contraseña temporal debe tener al menos ${minimo} caracteres.`, form, "#alta");

  if (tipo === "profesor") {
    const pedidos = String(form.get("creditos") ?? "").trim();
    const creditos = pedidos === "" ? undefined : leerCreditos(pedidos);
    if (pedidos !== "" && creditos === undefined) aCuentas("Los créditos de prueba deben ser un entero de 0 o más.", form, "#alta");
    const id = `p-${crypto.randomBytes(6).toString("hex")}`;
    const dados = modificar((db) => {
      if (db.profesores.some((p) => p.correo === correo)) return undefined;
      db.profesores.push({ id, tipo: tipoDeProfesor(correo), nombre, correo, contrasena: hashContrasena(clave), creadoEn: new Date().toISOString() });
      const cantidad = creditos ?? creditosPrueba(db);
      const prueba = movimientoPrueba(id, cantidad);
      if (prueba) db.movimientos.unshift(prueba);
      // Curso Demo 01, igual que al registrarse (CURSO_DEMO=0 lo apaga).
      if (process.env.CURSO_DEMO !== "0") agregarCursoDemo(db, id);
      return cantidad;
    });
    if (dados === undefined) aCuentas(`Ya existe un profesor con el correo ${correo}.`, form, "#alta");
    if (process.env.CURSO_DEMO !== "0") {
      try {
        crearHerramientasDemo(id);
      } catch (e) {
        console.error("No se pudieron crear las herramientas del Curso Demo 01", e);
      }
    }
    aCuentas(`Cuenta de profesor creada para ${nombre} con ${dados} créditos de prueba. Comparte la contraseña temporal por un medio seguro.`, form, "#alta");
  }

  const matricula = normalizarMatricula(String(form.get("matricula") ?? ""));
  if (!/^[A-Z0-9-]{3,20}$/.test(matricula)) aCuentas("La matrícula debe tener de 3 a 20 letras, números o guiones.", form, "#alta");
  const creada = modificar((db) => {
    if (cuentaAlumnoPorCorreo(db, correo)) return false;
    db.cuentasAlumno.push({
      id: `al-${crypto.randomBytes(6).toString("hex")}`,
      tipo: "alumno",
      correo,
      nombre,
      matricula,
      contrasena: hashContrasena(clave),
      creadoEn: new Date().toISOString(),
    });
    return true;
  });
  if (!creada) aCuentas(`Ya existe un alumno con el correo ${correo}.`, form, "#alta");
  aCuentas(`Cuenta de alumno creada para ${nombre}. Entra con su correo y la clave temporal.`, form, "#alta");
}

/** Borra una cuenta (profesor con todos sus cursos, o el acceso de un alumno). No se puede deshacer. */
export async function eliminarUsuario(form: FormData) {
  const admin = await requerirAdmin();
  const tipo = form.get("tipo") === "alumno" ? "alumno" : "profesor";
  const id = String(form.get("id") ?? "");
  if (form.get("confirmo") !== "si") aCuentas("Marca la casilla de confirmación para borrar la cuenta.", form, "#cuentas");
  const r: ResultadoBaja = modificar((db) =>
    tipo === "profesor" ? eliminarProfesor(db, id, { yo: admin.id, admins: correosAdmin() }) : eliminarCuentaAlumno(db, id),
  );
  if (!r.ok) aCuentas(r.error, form, "#cuentas");
  r.carpetas.forEach((c) => borrarCarpeta(c));
  aCuentas(`Se borró la cuenta de ${r.nombre}${tipo === "profesor" ? " con sus cursos" : ""}.`, form, tipo === "alumno" ? "#alumnos" : "#cuentas");
}
