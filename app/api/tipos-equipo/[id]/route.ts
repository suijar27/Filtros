import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const { nombre, sistema, descripcion, etapas } = body;

  // Reemplazar etapas
  await prisma.tipoEquipoEtapa.deleteMany({ where: { tipoEquipoId: id } });

  const tipo = await prisma.tipoEquipo.update({
    where: { id },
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
  return NextResponse.json(tipo);
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  await prisma.tipoEquipo.update({ where: { id }, data: { activo: false } });
  return NextResponse.json({ ok: true });
}
