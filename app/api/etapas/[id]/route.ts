import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const { nombre, descripcion, diasBase } = body;

  const etapa = await prisma.etapa.update({
    where: { id },
    data: { nombre, descripcion, diasBase: Number(diasBase) },
  });
  return NextResponse.json(etapa);
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  await prisma.etapa.update({ where: { id }, data: { activo: false } });
  return NextResponse.json({ ok: true });
}
