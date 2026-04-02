export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function isOverdue(date: string | Date): boolean {
  return new Date(date) < new Date();
}

export function daysUntil(date: string | Date): number {
  const diff = new Date(date).getTime() - new Date().getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function sistemaLabel(sistema: string): string {
  const map: Record<string, string> = {
    RO: "Osmosis Inversa",
    UF: "Ultrafiltración",
    RO_UF: "RO + UF",
  };
  return map[sistema] ?? sistema;
}

export function estadoColor(estado: string): string {
  const map: Record<string, string> = {
    ABIERTO: "bg-yellow-100 text-yellow-800",
    CERRADO: "bg-green-100 text-green-800",
    FACTURADO: "bg-blue-100 text-blue-800",
  };
  return map[estado] ?? "bg-gray-100 text-gray-800";
}

export function estadoLabel(estado: string): string {
  const map: Record<string, string> = {
    ABIERTO: "Abierto",
    CERRADO: "Cerrado",
    FACTURADO: "Facturado",
  };
  return map[estado] ?? estado;
}

export function tipoOrdenLabel(tipo: string): string {
  const map: Record<string, string> = {
    MANTENIMIENTO: "Mantenimiento",
    RECLAMO: "Reclamo",
    REPARACION: "Reparación",
  };
  return map[tipo] ?? tipo;
}
