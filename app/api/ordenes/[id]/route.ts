import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDays } from "@/lib/utils";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const orden = await prisma.ordenServicio.findUnique({
    where: { id },
    include: {
      equipo: {
        include: {
          cliente: true,
          tipoEquipo: true,
          etapas: { include: { etapa: true } },
        },
      },
      creadoPor: true,
      asignadoA: true,
      items: { include: { etapa: true } },
    },
  });
  if (!orden) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json(orden);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const { estado, notas, asignadoAId, items } = body;

  const orden = await prisma.ordenServicio.findUnique({
    where: { id },
    include: { equipo: { include: { etapas: { include: { etapa: true } } } } },
  });
  if (!orden) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  // Procesar items: si hay cambio de filtros, renovar proximos cambios
  if (items && items.length > 0) {
    await prisma.ordenItem.deleteMany({ where: { ordenId: id } });
    await prisma.ordenItem.createMany({
      data: items.map((item: { etapaId?: string; accion: string; descripcion?: string; repuesto?: string }) => ({
        ordenId: id,
        etapaId: item.etapaId || null,
        accion: item.accion,
        descripcion: item.descripcion,
        repuesto: item.repuesto,
      })),
    });

    // Para cada etapa con cambio de filtro, actualizar próximo cambio
    const hoy = new Date();
    for (const item of items) {
      if (item.etapaId && item.accion === "Cambio de filtro") {
        const equipoEtapa = orden.equipo.etapas.find(
          (ee) => ee.etapaId === item.etapaId
        );
        if (equipoEtapa) {
          const diasEfectivos = Math.round(
            (equipoEtapa.etapa.diasBase * orden.equipo.factor) / 10
          );
          await prisma.equipoEtapa.update({
            where: { id: equipoEtapa.id },
            data: {
              ultimoCambio: hoy,
              proximoCambio: addDays(hoy, diasEfectivos),
            },
          });
        }
      }
    }
  }

  const updated = await prisma.ordenServicio.update({
    where: { id },
    data: {
      estado: estado || orden.estado,
      notas,
      asignadoAId: asignadoAId !== undefined ? asignadoAId : orden.asignadoAId,
      fechaCierre:
        estado === "CERRADO" || estado === "FACTURADO" ? new Date() : orden.fechaCierre,
    },
    include: {
      equipo: { include: { cliente: true, tipoEquipo: true } },
      creadoPor: true,
      asignadoA: true,
      items: { include: { etapa: true } },
    },
  });
  return NextResponse.json(updated);
}
