import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const equipo = await prisma.equipo.findUnique({
    where: { id },
    include: {
      cliente: true,
      tipoEquipo: { include: { etapas: { orderBy: { orden: "asc" }, include: { etapa: true } } } },
      etapas: { include: { etapa: true } },
      ordenes: {
        orderBy: { createdAt: "desc" },
        include: { creadoPor: true, asignadoA: true, items: { include: { etapa: true } } },
      },
    },
  });
  if (!equipo) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json(equipo);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const { serie, factor, notas } = body;

  const equipo = await prisma.equipo.update({
    where: { id },
    data: { serie, factor: Number(factor), notas },
  });
  return NextResponse.json(equipo);
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  await prisma.equipo.update({ where: { id }, data: { activo: false } });
  return NextResponse.json({ ok: true });
}
