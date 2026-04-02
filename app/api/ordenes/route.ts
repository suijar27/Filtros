import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const estado = searchParams.get("estado");

  const where: Record<string, unknown> = {};
  if (estado) where.estado = estado;

  // Técnicos ven solo las asignadas a ellos
  if (session.user.role === "TECNICO") {
    where.asignadoAId = session.user.id;
  }

  const ordenes = await prisma.ordenServicio.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      equipo: { include: { cliente: true, tipoEquipo: true } },
      creadoPor: true,
      asignadoA: true,
      items: { include: { etapa: true } },
    },
  });
  return NextResponse.json(ordenes);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await req.json();
  const { equipoId, tipo, descripcion, asignadoAId } = body;

  if (!equipoId || !tipo)
    return NextResponse.json({ error: "Faltan campos requeridos" }, { status: 400 });

  const orden = await prisma.ordenServicio.create({
    data: {
      equipoId,
      tipo,
      descripcion,
      asignadoAId: asignadoAId || null,
      creadoPorId: session.user.id,
    },
    include: {
      equipo: { include: { cliente: true, tipoEquipo: true } },
      creadoPor: true,
      asignadoA: true,
      items: true,
    },
  });
  return NextResponse.json(orden, { status: 201 });
}
