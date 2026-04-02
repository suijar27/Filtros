import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const clientes = await prisma.cliente.findMany({
    where: { activo: true },
    orderBy: { nombre: "asc" },
    include: { _count: { select: { equipos: true } } },
  });
  return NextResponse.json(clientes);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await req.json();
  const { nombre, direccion, telefono, email, tipo } = body;

  if (!nombre)
    return NextResponse.json({ error: "El nombre es requerido" }, { status: 400 });

  const cliente = await prisma.cliente.create({
    data: { nombre, direccion, telefono, email, tipo: tipo || "Casa" },
  });
  return NextResponse.json(cliente, { status: 201 });
}
