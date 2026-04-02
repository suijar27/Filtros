"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Wrench } from "lucide-react";
import Modal from "@/components/Modal";
import { formatDate, sistemaLabel, daysUntil } from "@/lib/utils";

interface Etapa {
  id: string;
  nombre: string;
  diasBase: number;
}

interface TipoEquipo {
  id: string;
  nombre: string;
  sistema: string;
  etapas: { orden: number; etapa: Etapa }[];
}

interface Cliente {
  id: string;
  nombre: string;
  tipo: string;
}

interface EquipoEtapa {
  id: string;
  etapaId: string;
  ultimoCambio: string;
  proximoCambio: string;
  etapa: Etapa;
}

interface Equipo {
  id: string;
  serie: string | null;
  factor: number;
  fechaInstalacion: string;
  notas: string | null;
  cliente: Cliente;
  tipoEquipo: TipoEquipo;
  etapas: EquipoEtapa[];
}

export default function EquiposPage() {
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [tipos, setTipos] = useState<TipoEquipo[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Equipo | null>(null);
  const [form, setForm] = useState({
    serie: "",
    clienteId: "",
    tipoEquipoId: "",
    factor: "10",
    fechaInstalacion: new Date().toISOString().split("T")[0],
    notas: "",
  });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  async function load() {
    const [eqRes, clRes, tiRes] = await Promise.all([
      fetch("/api/equipos"),
      fetch("/api/clientes"),
      fetch("/api/tipos-equipo"),
    ]);
    setEquipos(await eqRes.json());
    setClientes(await clRes.json());
    setTipos(await tiRes.json());
  }

  useEffect(() => { load(); }, []);

  function openNew() {
    setEditing(null);
    setForm({
      serie: "",
      clienteId: "",
      tipoEquipoId: "",
      factor: "10",
      fechaInstalacion: new Date().toISOString().split("T")[0],
      notas: "",
    });
    setShowModal(true);
  }

  function openEdit(e: Equipo) {
    setEditing(e);
    setForm({
      serie: e.serie ?? "",
      clienteId: e.cliente.id,
      tipoEquipoId: e.tipoEquipo.id,
      factor: String(e.factor),
      fechaInstalacion: e.fechaInstalacion.split("T")[0],
      notas: e.notas ?? "",
    });
    setShowModal(true);
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setLoading(true);
    const url = editing ? `/api/equipos/${editing.id}` : "/api/equipos";
    const method = editing ? "PUT" : "POST";
    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, factor: Number(form.factor) }),
    });
    setShowModal(false);
    setLoading(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar este equipo?")) return;
    await fetch(`/api/equipos/${id}`, { method: "DELETE" });
    load();
  }

  const filtered = equipos.filter(
    (e) =>
      e.cliente.nombre.toLowerCase().includes(search.toLowerCase()) ||
      (e.serie ?? "").toLowerCase().includes(search.toLowerCase()) ||
      e.tipoEquipo.nombre.toLowerCase().includes(search.toLowerCase())
  );

  function proximoVencimiento(etapas: EquipoEtapa[]): EquipoEtapa | undefined {
    return etapas.sort(
      (a, b) => new Date(a.proximoCambio).getTime() - new Date(b.proximoCambio).getTime()
    )[0];
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Wrench className="w-6 h-6 text-blue-600" />
          <h1 className="text-xl font-bold text-gray-800">Equipos Instalados</h1>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nuevo Equipo
        </button>
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Buscar por cliente, serie o tipo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-xs border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Cliente</th>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Tipo / Serie</th>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Factor</th>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Próx. vencimiento</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((e) => {
              const prox = proximoVencimiento(e.etapas);
              const dias = prox ? daysUntil(prox.proximoCambio) : null;
              const vencColor =
                dias === null
                  ? "text-gray-400"
                  : dias < 0
                  ? "text-red-600 font-medium"
                  : dias <= 7
                  ? "text-orange-600 font-medium"
                  : "text-green-600";

              return (
                <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-800">{e.cliente.nombre}</p>
                    <p className="text-xs text-gray-400">{e.cliente.tipo}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-gray-700">{e.tipoEquipo.nombre}</p>
                    <p className="text-xs text-gray-400">
                      {sistemaLabel(e.tipoEquipo.sistema)}
                      {e.serie ? ` · Serie: ${e.serie}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="bg-indigo-50 text-indigo-700 text-xs font-medium px-2 py-0.5 rounded-full">
                      Factor {e.factor}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {prox ? (
                      <div>
                        <p className={`text-xs ${vencColor}`}>
                          {dias !== null && dias < 0
                            ? `Vencido hace ${Math.abs(dias)} días`
                            : dias === 0
                            ? "Vence hoy"
                            : `En ${dias} días`}
                        </p>
                        <p className="text-xs text-gray-400">
                          {prox.etapa.nombre} · {formatDate(prox.proximoCambio)}
                        </p>
                      </div>
                    ) : (
                      <span className="text-gray-400 text-xs">Sin etapas</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        onClick={() => openEdit(e)}
                        className="text-gray-400 hover:text-blue-600 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(e.id)}
                        className="text-gray-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  {search ? "Sin resultados" : "No hay equipos registrados."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal
          title={editing ? "Editar Equipo" : "Registrar Nuevo Equipo"}
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {!editing && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cliente *</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={form.clienteId}
                    onChange={(e) => setForm({ ...form, clienteId: e.target.value })}
                    required
                  >
                    <option value="">— Seleccionar cliente —</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Equipo *</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={form.tipoEquipoId}
                    onChange={(e) => setForm({ ...form, tipoEquipoId: e.target.value })}
                    required
                  >
                    <option value="">— Seleccionar tipo —</option>
                    {tipos.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nombre} ({sistemaLabel(t.sistema)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Fecha de instalación
                  </label>
                  <input
                    type="date"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={form.fechaInstalacion}
                    onChange={(e) => setForm({ ...form, fechaInstalacion: e.target.value })}
                  />
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Número de serie</label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.serie}
                onChange={(e) => setForm({ ...form, serie: e.target.value })}
                placeholder="ej: RO-2024-001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Factor de uso (1-10) *
              </label>
              <input
                type="range"
                min="1"
                max="10"
                className="w-full"
                value={form.factor}
                onChange={(e) => setForm({ ...form, factor: e.target.value })}
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>1 - Muy alta demanda</span>
                <span className="font-medium text-blue-600">Factor: {form.factor}</span>
                <span>10 - Uso normal</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
              <textarea
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={2}
                value={form.notas}
                onChange={(e) => setForm({ ...form, notas: e.target.value })}
                placeholder="Observaciones del equipo..."
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex-1 border border-gray-300 text-gray-700 text-sm font-medium py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 rounded-lg transition-colors disabled:opacity-60"
              >
                {loading ? "Guardando..." : editing ? "Guardar cambios" : "Registrar equipo"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
