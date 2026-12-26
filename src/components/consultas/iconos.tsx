// Íconos de los tipos de pregunta de las consultas en vivo (trazo, como los del menú).
import type { TipoPregunta } from "@/lib/consultas";

const trazo = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  className: "h-4 w-4 shrink-0",
};

export function IconoTipo({ tipo }: { tipo: TipoPregunta }) {
  switch (tipo) {
    case "unica":
      return (
        <svg {...trazo}>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3.5" fill="currentColor" />
        </svg>
      );
    case "multiple":
      return (
        <svg {...trazo}>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="m8 12 3 3 5-6" />
        </svg>
      );
    case "vf":
      return (
        <svg {...trazo}>
          <path d="m3 12 3 3 5-6M14 8l6 7M20 8l-6 7" />
        </svg>
      );
    case "sino":
      return (
        <svg {...trazo}>
          <path d="M7 11v9H4v-9ZM7 11l4-7a2 2 0 0 1 3 2l-1 4h6a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.8 20H7" />
        </svg>
      );
    case "texto":
      return (
        <svg {...trazo}>
          <path d="M4 5h16v11H9l-5 4Z" />
          <path d="M8 9h8M8 12h5" />
        </svg>
      );
    case "palabra":
      return (
        <svg {...trazo}>
          <path d="M7 18a4 4 0 0 1-.6-8A5.5 5.5 0 0 1 17 8.5a4.8 4.8 0 0 1 .5 9.5Z" />
        </svg>
      );
    case "ranking":
      return (
        <svg {...trazo}>
          <path d="M4 20V13h4v7M10 20V8h4v12M16 20v-9h4v9M3 20h18" />
        </svg>
      );
  }
}

