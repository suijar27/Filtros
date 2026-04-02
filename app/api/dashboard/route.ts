import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDays } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  // Buscar vencimientos desde el primer vencido hasta hoy + 7 días
  const hasta = addDays(new Date(), 7);

  const vencimientos = await prisma.equipoEtapa.findMany({
    where: {
      proximoCambio: { lte: hasta },
      equipo: { activo: true },
    },
    orderBy: { proximoCambio: "asc" },
    include: {
      etapa: true,
      equipo: {
        include: {
          cliente: true,
          tipoEquipo: true,
        },
      },
    },
  });

  // Órdenes abiertas
  const ordenesAbiertas = await prisma.ordenServicio.count({
    where: { estado: "ABIERTO" },
  });

  const totalEquipos = await prisma.equipo.count({ where: { activo: true } });
  const totalClientes = await prisma.cliente.count({ where: { activo: true } });

  return NextResponse.json({
    vencimientos,
    stats: { ordenesAbiertas, totalEquipos, totalClientes },
  });
}
