import type { Metadata, Viewport } from "next";
import { Caveat, Geist, Geist_Mono, Inter } from "next/font/google";
import { PermisoArchivos } from "@/components/permiso-archivos";
import { ProveedorTextos } from "@/components/proveedor-textos";
import { idiomaActual, textos, textosPublicos } from "@/lib/i18n/servidor";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Letra manuscrita para simular la escritura del alumno en la vista previa de hojas.
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });
// Letra de las hojas de actividad impresas (Inter con tamaño óptico para los títulos).
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], axes: ["opsz"], style: ["normal", "italic"] });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return {
    title: { default: t.meta.titulo, template: "%s · iEureka-Grader" },
    description: t.meta.descripcion,
    applicationName: "iEureka-Grader",
    // Al agregarla a la pantalla de inicio en iPhone o iPad abre como app, sin la barra de Safari.
    appleWebApp: { capable: true, title: "iEureka-Grader", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: "#2554e8",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Las vistas de trabajo ponen su propio proveedor de textos (con el idioma del profesor);
  // aquí van los de las páginas públicas porque este layout no se vuelve a dibujar al navegar.
  const { idioma, t, locale } = await textosPublicos();
  return (
    <html
      lang={await idiomaActual()}
      className={`${geistSans.variable} ${geistMono.variable} ${caveat.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <ProveedorTextos valor={{ idioma, t, locale }}>
          {children}
          {/* Aviso de permiso antes de abrir el selector de archivos o la cámara (en el idioma de la página). */}
          <PermisoArchivos />
        </ProveedorTextos>
      </body>
    </html>
  );
}
