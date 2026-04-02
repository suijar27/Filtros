import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const etapas = await prisma.etapa.findMany({
    where: { activo: true },
    orderBy: { nombre: "asc" },
  });
  return NextResponse.json(etapas);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await req.json();
  const { nombre, descripcion, diasBase } = body;

  if (!nombre || !diasBase)
    return NextResponse.json({ error: "Faltan campos" }, { status: 400 });

  const etapa = await prisma.etapa.create({
    data: { nombre, descripcion, diasBase: Number(diasBase) },
  });
  return NextResponse.json(etapa, { status: 201 });
}
