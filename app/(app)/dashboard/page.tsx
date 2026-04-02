"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle, Clock, Wrench, Users, ClipboardList, CalendarDays } from "lucide-react";
import { formatDate, daysUntil, sistemaLabel } from "@/lib/utils";
import Link from "next/link";

interface Etapa {
  nombre: string;
  diasBase: number;
}

interface EquipoEtapa {
  id: string;
  proximoCambio: string;
  ultimoCambio: string;
  etapa: Etapa;
  equipo: {
    id: string;
    serie: string | null;
    factor: number;
    tipoEquipo: { nombre: string; sistema: string };
    cliente: { id: string; nombre: string; tipo: string; telefono: string | null };
  };
}

interface Stats {
  ordenesAbiertas: number;
  totalEquipos: number;
  totalClientes: number;
}

export default function DashboardPage() {
  const [vencimientos, setVencimientos] = useState<EquipoEtapa[]>([]);
  const [stats, setStats] = useState<Stats>({ ordenesAbiertas: 0, totalEquipos: 0, totalClientes: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((data) => {
        setVencimientos(data.vencimientos ?? []);
        setStats(data.stats ?? {});
        setLoading(false);
      });
  }, []);

  const vencidos = vencimientos.filter((v) => daysUntil(v.proximoCambio) < 0);
  const hoy = vencimientos.filter((v) => daysUntil(v.proximoCambio) === 0);
  const proximos = vencimientos.filter((v) => daysUntil(v.proximoCambio) > 0);

  function VencimientoCard({ v }: { v: EquipoEtapa }) {
    const dias = daysUntil(v.proximoCambio);
    const isVencido = dias < 0;
    const isHoy = dias === 0;

    return (
      <div
        className={`rounded-lg border p-4 ${
          isVencido
            ? "border-red-200 bg-red-50"
            : isHoy
            ? "border-orange-200 bg-orange-50"
            : "border-yellow-100 bg-yellow-50"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-medium text-gray-800 truncate">{v.equipo.cliente.nombre}</p>
            <p className="text-xs text-gray-500 truncate">
              {v.equipo.tipoEquipo.nombre} · {sistemaLabel(v.equipo.tipoEquipo.sistema)}
              {v.equipo.serie ? ` · ${v.equipo.serie}` : ""}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              Etapa: <span className="font-medium">{v.etapa.nombre}</span>
            </p>
            {v.equipo.cliente.telefono && (
              <p className="text-xs text-gray-400 mt-0.5">📞 {v.equipo.cliente.telefono}</p>
            )}
          </div>
          <div className="text-right flex-shrink-0">
            {isVencido ? (
              <span className="text-xs font-medium text-red-700 bg-red-100 px-2 py-0.5 rounded-full whitespace-nowrap">
                Vencido hace {Math.abs(dias)} d
              </span>
            ) : isHoy ? (
              <span className="text-xs font-medium text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full whitespace-nowrap">
                Vence hoy
              </span>
            ) : (
              <span className="text-xs font-medium text-yellow-700 bg-yellow-100 px-2 py-0.5 rounded-full whitespace-nowrap">
                En {dias} días
              </span>
            )}
            <p className="text-xs text-gray-400 mt-1">{formatDate(v.proximoCambio)}</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        Cargando...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <CalendarDays className="w-6 h-6 text-blue-600" />
        <h1 className="text-xl font-bold text-gray-800">Dashboard</h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex items-center gap-4">
          <div className="bg-red-100 rounded-lg p-2.5">
            <AlertCircle className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-800">{stats.ordenesAbiertas}</p>
            <p className="text-sm text-gray-500">Órdenes abiertas</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex items-center gap-4">
          <div className="bg-blue-100 rounded-lg p-2.5">
            <Wrench className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-800">{stats.totalEquipos}</p>
            <p className="text-sm text-gray-500">Equipos activos</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex items-center gap-4">
          <div className="bg-green-100 rounded-lg p-2.5">
            <Users className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-800">{stats.totalClientes}</p>
            <p className="text-sm text-gray-500">Clientes</p>
          </div>
        </div>
      </div>

      {/* Calendario de vencimientos */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800 flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-500" />
            Vencimientos pendientes (próximos 7 días)
          </h2>
          <Link
            href="/ordenes"
            className="text-sm text-blue-600 hover:underline flex items-center gap-1"
          >
            <ClipboardList className="w-4 h-4" />
            Ver órdenes
          </Link>
        </div>

        {vencimientos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-400 gap-2">
            <CheckCircle className="w-10 h-10 text-green-300" />
            <p>No hay vencimientos en los próximos 7 días</p>
          </div>
        ) : (
          <div className="space-y-4">
            {vencidos.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-red-600 mb-2 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Vencidos ({vencidos.length})
                </h3>
                <div className="space-y-2">
                  {vencidos.map((v) => <VencimientoCard key={v.id} v={v} />)}
                </div>
              </div>
            )}

            {hoy.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-orange-600 mb-2">
                  Hoy ({hoy.length})
                </h3>
                <div className="space-y-2">
                  {hoy.map((v) => <VencimientoCard key={v.id} v={v} />)}
                </div>
              </div>
            )}

            {proximos.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-yellow-700 mb-2">
                  Próximos 7 días ({proximos.length})
                </h3>
                <div className="space-y-2">
                  {proximos.map((v) => <VencimientoCard key={v.id} v={v} />)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
