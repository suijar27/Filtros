import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDays } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const equipos = await prisma.equipo.findMany({
    where: { activo: true },
    orderBy: { createdAt: "desc" },
    include: {
      cliente: true,
      tipoEquipo: true,
      etapas: { include: { etapa: true } },
    },
  });
  return NextResponse.json(equipos);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await req.json();
  const { serie, clienteId, tipoEquipoId, factor, fechaInstalacion, notas } = body;

  if (!clienteId || !tipoEquipoId)
    return NextResponse.json({ error: "Faltan campos requeridos" }, { status: 400 });

  const factorNum = Number(factor) || 10;
  const instalacion = fechaInstalacion ? new Date(fechaInstalacion) : new Date();

  // Obtener las etapas del tipo de equipo
  const tipoEtapas = await prisma.tipoEquipoEtapa.findMany({
    where: { tipoEquipoId },
    include: { etapa: true },
  });

  // Calcular próximo cambio por etapa según factor
  const equipoEtapas = tipoEtapas.map((te) => {
    const diasEfectivos = Math.round((te.etapa.diasBase * factorNum) / 10);
    return {
      etapaId: te.etapaId,
      ultimoCambio: instalacion,
      proximoCambio: addDays(instalacion, diasEfectivos),
    };
  });

  const equipo = await prisma.equipo.create({
    data: {
      serie,
      clienteId,
      tipoEquipoId,
      factor: factorNum,
      fechaInstalacion: instalacion,
      notas,
      etapas: { create: equipoEtapas },
    },
    include: {
      cliente: true,
      tipoEquipo: true,
      etapas: { include: { etapa: true } },
    },
  });
  return NextResponse.json(equipo, { status: 201 });
}
