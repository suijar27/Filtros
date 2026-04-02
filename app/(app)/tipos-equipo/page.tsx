"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Settings, GripVertical, X } from "lucide-react";
import Modal from "@/components/Modal";
import { sistemaLabel } from "@/lib/utils";

interface Etapa {
  id: string;
  nombre: string;
  diasBase: number;
}

interface TipoEquipo {
  id: string;
  nombre: string;
  sistema: string;
  descripcion: string | null;
  etapas: { id: string; orden: number; etapa: Etapa }[];
}

const SISTEMAS = ["RO", "UF", "RO_UF"];

export default function TiposEquipoPage() {
  const [tipos, setTipos] = useState<TipoEquipo[]>([]);
  const [etapasDisponibles, setEtapasDisponibles] = useState<Etapa[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<TipoEquipo | null>(null);
  const [form, setForm] = useState({ nombre: "", sistema: "RO", descripcion: "" });
  const [etapasSeleccionadas, setEtapasSeleccionadas] = useState<{ etapaId: string; orden: number }[]>([]);
  const [loading, setLoading] = useState(false);

  async function load() {
    const [tiposRes, etapasRes] = await Promise.all([
      fetch("/api/tipos-equipo"),
      fetch("/api/etapas"),
    ]);
    setTipos(await tiposRes.json());
    setEtapasDisponibles(await etapasRes.json());
  }

  useEffect(() => { load(); }, []);

  function openNew() {
    setEditing(null);
    setForm({ nombre: "", sistema: "RO", descripcion: "" });
    setEtapasSeleccionadas([]);
    setShowModal(true);
  }

  function openEdit(t: TipoEquipo) {
    setEditing(t);
    setForm({ nombre: t.nombre, sistema: t.sistema, descripcion: t.descripcion ?? "" });
    setEtapasSeleccionadas(
      t.etapas
        .sort((a, b) => a.orden - b.orden)
        .map((e) => ({ etapaId: e.etapa.id, orden: e.orden }))
    );
    setShowModal(true);
  }

  function addEtapa(etapaId: string) {
    if (etapasSeleccionadas.find((e) => e.etapaId === etapaId)) return;
    setEtapasSeleccionadas((prev) => [
      ...prev,
      { etapaId, orden: prev.length + 1 },
    ]);
  }

  function removeEtapa(etapaId: string) {
    setEtapasSeleccionadas((prev) =>
      prev
        .filter((e) => e.etapaId !== etapaId)
        .map((e, i) => ({ ...e, orden: i + 1 }))
    );
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setLoading(true);
    const url = editing ? `/api/tipos-equipo/${editing.id}` : "/api/tipos-equipo";
    const method = editing ? "PUT" : "POST";
    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, etapas: etapasSeleccionadas }),
    });
    setShowModal(false);
    setLoading(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar este tipo de equipo?")) return;
    await fetch(`/api/tipos-equipo/${id}`, { method: "DELETE" });
    load();
  }

  const sistemaColors: Record<string, string> = {
    RO: "bg-blue-100 text-blue-700",
    UF: "bg-green-100 text-green-700",
    RO_UF: "bg-purple-100 text-purple-700",
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Settings className="w-6 h-6 text-blue-600" />
          <h1 className="text-xl font-bold text-gray-800">Tipos de Equipo</h1>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nuevo Tipo
        </button>
      </div>

      <div className="grid gap-4">
        {tipos.map((t) => (
          <div key={t.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-gray-800">{t.nombre}</h3>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${sistemaColors[t.sistema] ?? "bg-gray-100 text-gray-700"}`}>
                    {sistemaLabel(t.sistema)}
                  </span>
                </div>
                {t.descripcion && <p className="text-sm text-gray-500">{t.descripcion}</p>}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => openEdit(t)} className="text-gray-400 hover:text-blue-600 transition-colors">
                  <Pencil className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(t.id)} className="text-gray-400 hover:text-red-600 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {t.etapas
                .sort((a, b) => a.orden - b.orden)
                .map((e) => (
                  <div key={e.id} className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
                    <span className="text-xs font-medium text-gray-500">#{e.orden}</span>
                    <span className="text-sm text-gray-700">{e.etapa.nombre}</span>
                    <span className="text-xs text-gray-400">({e.etapa.diasBase}d)</span>
                  </div>
                ))}
              {t.etapas.length === 0 && (
                <span className="text-sm text-gray-400">Sin etapas definidas</span>
              )}
            </div>
          </div>
        ))}
        {tipos.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
            No hay tipos de equipo definidos.
          </div>
        )}
      </div>

      {showModal && (
        <Modal
          title={editing ? "Editar Tipo de Equipo" : "Nuevo Tipo de Equipo"}
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                required
                placeholder="ej: Osmosis Inversa 5 Etapas"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sistema *</label>
              <select
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.sistema}
                onChange={(e) => setForm({ ...form, sistema: e.target.value })}
              >
                {SISTEMAS.map((s) => (
                  <option key={s} value={s}>{sistemaLabel(s)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                placeholder="Descripción opcional"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Etapas</label>
              <select
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                onChange={(e) => { if (e.target.value) addEtapa(e.target.value); e.target.value = ""; }}
                defaultValue=""
              >
                <option value="">— Agregar etapa —</option>
                {etapasDisponibles
                  .filter((e) => !etapasSeleccionadas.find((s) => s.etapaId === e.id))
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nombre} ({e.diasBase} días)
                    </option>
                  ))}
              </select>

              <div className="space-y-2">
                {etapasSeleccionadas.map((sel, idx) => {
                  const etapa = etapasDisponibles.find((e) => e.id === sel.etapaId);
                  return (
                    <div key={sel.etapaId} className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                      <GripVertical className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-xs font-medium text-gray-500 w-5">#{idx + 1}</span>
                      <span className="flex-1 text-sm text-gray-700">{etapa?.nombre}</span>
                      <span className="text-xs text-gray-400">{etapa?.diasBase}d</span>
                      <button type="button" onClick={() => removeEtapa(sel.etapaId)}>
                        <X className="w-4 h-4 text-gray-400 hover:text-red-500 transition-colors" />
                      </button>
                    </div>
                  );
                })}
              </div>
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
                {loading ? "Guardando..." : editing ? "Guardar cambios" : "Crear tipo"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
