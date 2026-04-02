import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Iniciando seed...");

  // Usuarios
  const adminPass = await bcrypt.hash("admin123", 10);
  const tecnicoPass = await bcrypt.hash("tecnico123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@aquafilter.com" },
    update: {},
    create: {
      nombre: "Administrador",
      email: "admin@aquafilter.com",
      password: adminPass,
      role: "ADMIN",
    },
  });

  const tecnico = await prisma.user.upsert({
    where: { email: "tecnico@aquafilter.com" },
    update: {},
    create: {
      nombre: "Juan Técnico",
      email: "tecnico@aquafilter.com",
      password: tecnicoPass,
      role: "TECNICO",
    },
  });

  console.log("✅ Usuarios creados");

  // Etapas
  const etapas = await Promise.all([
    prisma.etapa.upsert({
      where: { id: "etapa-sedimento" },
      update: {},
      create: { id: "etapa-sedimento", nombre: "Pre-filtro de sedimento", descripcion: "Filtro de sedimento 5 micrones", diasBase: 90 },
    }),
    prisma.etapa.upsert({
      where: { id: "etapa-carbon-bloque" },
      update: {},
      create: { id: "etapa-carbon-bloque", nombre: "Carbón bloque", descripcion: "Filtro de carbón activado en bloque", diasBase: 180 },
    }),
    prisma.etapa.upsert({
      where: { id: "etapa-membrana-ro" },
      update: {},
      create: { id: "etapa-membrana-ro", nombre: "Membrana RO", descripcion: "Membrana de osmosis inversa 75 GPD", diasBase: 730 },
    }),
    prisma.etapa.upsert({
      where: { id: "etapa-carbon-post" },
      update: {},
      create: { id: "etapa-carbon-post", nombre: "Post-filtro de carbón", descripcion: "Carbón activado post membrana", diasBase: 365 },
    }),
    prisma.etapa.upsert({
      where: { id: "etapa-membrana-uf" },
      update: {},
      create: { id: "etapa-membrana-uf", nombre: "Membrana UF", descripcion: "Membrana de ultrafiltración", diasBase: 365 },
    }),
  ]);

  console.log("✅ Etapas creadas");

  // Tipos de equipo
  const tipoRO = await prisma.tipoEquipo.upsert({
    where: { id: "tipo-ro-5etapas" },
    update: {},
    create: {
      id: "tipo-ro-5etapas",
      nombre: "Osmosis Inversa 5 Etapas",
      sistema: "RO",
      descripcion: "Sistema de osmosis inversa domiciliario",
      etapas: {
        create: [
          { etapaId: "etapa-sedimento", orden: 1 },
          { etapaId: "etapa-carbon-bloque", orden: 2 },
          { etapaId: "etapa-membrana-ro", orden: 3 },
          { etapaId: "etapa-carbon-post", orden: 4 },
        ],
      },
    },
  });

  const tipoUF = await prisma.tipoEquipo.upsert({
    where: { id: "tipo-uf-3etapas" },
    update: {},
    create: {
      id: "tipo-uf-3etapas",
      nombre: "Ultrafiltración 3 Etapas",
      sistema: "UF",
      descripcion: "Sistema de ultrafiltración bajo mesada",
      etapas: {
        create: [
          { etapaId: "etapa-sedimento", orden: 1 },
          { etapaId: "etapa-membrana-uf", orden: 2 },
          { etapaId: "etapa-carbon-post", orden: 3 },
        ],
      },
    },
  });

  console.log("✅ Tipos de equipo creados");

  // Cliente demo
  const cliente = await prisma.cliente.upsert({
    where: { id: "cliente-demo" },
    update: {},
    create: {
      id: "cliente-demo",
      nombre: "García, María",
      tipo: "Casa",
      direccion: "Av. Rivadavia 1234, CABA",
      telefono: "11-4567-8901",
      email: "maria.garcia@email.com",
    },
  });

  // Equipo demo: instalado hace 80 días (pre-filtro casi vencido)
  const fechaInstalacion = new Date();
  fechaInstalacion.setDate(fechaInstalacion.getDate() - 80);

  const equipoExistente = await prisma.equipo.findFirst({
    where: { clienteId: "cliente-demo", tipoEquipoId: "tipo-ro-5etapas" },
  });

  if (!equipoExistente) {
    const addDays = (d: Date, n: number) => {
      const r = new Date(d);
      r.setDate(r.getDate() + n);
      return r;
    };

    const factor = 10;
    await prisma.equipo.create({
      data: {
        serie: "RO-2024-001",
        clienteId: "cliente-demo",
        tipoEquipoId: "tipo-ro-5etapas",
        factor,
        fechaInstalacion,
        etapas: {
          create: [
            {
              etapaId: "etapa-sedimento",
              ultimoCambio: fechaInstalacion,
              proximoCambio: addDays(fechaInstalacion, Math.round(90 * factor / 10)),
            },
            {
              etapaId: "etapa-carbon-bloque",
              ultimoCambio: fechaInstalacion,
              proximoCambio: addDays(fechaInstalacion, Math.round(180 * factor / 10)),
            },
            {
              etapaId: "etapa-membrana-ro",
              ultimoCambio: fechaInstalacion,
              proximoCambio: addDays(fechaInstalacion, Math.round(730 * factor / 10)),
            },
            {
              etapaId: "etapa-carbon-post",
              ultimoCambio: fechaInstalacion,
              proximoCambio: addDays(fechaInstalacion, Math.round(365 * factor / 10)),
            },
          ],
        },
      },
    });
    console.log("✅ Equipo demo creado (sedimento vence en ~10 días)");
  }

  console.log("\n🎉 Seed completado!");
  console.log("   Admin:   admin@aquafilter.com / admin123");
  console.log("   Técnico: tecnico@aquafilter.com / tecnico123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
