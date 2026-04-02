import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const users = await prisma.user.findMany({
    where: { activo: true },
    select: { id: true, nombre: true, email: true, role: true },
    orderBy: { nombre: "asc" },
  });
  return NextResponse.json(users);
}
