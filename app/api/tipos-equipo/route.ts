import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const tipos = await prisma.tipoEquipo.findMany({
    where: { activo: true },
    orderBy: { nombre: "asc" },
    include: {
      etapas: {
        orderBy: { orden: "asc" },
        include: { etapa: true },
      },
    },
  });
  return NextResponse.json(tipos);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await req.json();
  const { nombre, sistema, descripcion, etapas } = body;

  if (!nombre || !sistema)
    return NextResponse.json({ error: "Faltan campos requeridos" }, { status: 400 });

  const tipo = await prisma.tipoEquipo.create({
    data: {
      nombre,
      sistema,
      descripcion,
      etapas: {
        create: (etapas as { etapaId: string; orden: number }[]).map((e) => ({
          etapaId: e.etapaId,
          orden: e.orden,
        })),
      },
    },
    include: {
      etapas: { orderBy: { orden: "asc" }, include: { etapa: true } },
    },
  });
  return NextResponse.json(tipo, { status: 201 });
}
