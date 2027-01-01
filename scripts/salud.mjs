// HEALTHCHECK de Docker: pide /api/salud dentro del contenedor y sale con 0 (sano) o 1 (enfermo).
// Docker lo corre cada 30 s; tras 3 fallas seguidas marca el contenedor "unhealthy" y
// despliegue/vigilar.sh lo reinicia.
const puerto = process.env.PORT || "3000";
try {
  const r = await fetch(`http://127.0.0.1:${puerto}/api/salud`, { signal: AbortSignal.timeout(8000) });
  const cuerpo = await r.json().catch(() => ({}));
  if (r.ok && cuerpo.estado === "ok") process.exit(0);
  const fallas = (cuerpo.comprobaciones ?? []).filter((c) => !c.ok).map((c) => `${c.nombre}: ${c.detalle}`);
  console.log(`HTTP ${r.status} ${fallas.join("; ")}`);
} catch (e) {
  console.log(`Sin respuesta: ${e instanceof Error ? e.message : e}`);
}
process.exit(1);
