"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Layers } from "lucide-react";
import Modal from "@/components/Modal";

interface Etapa {
  id: string;
  nombre: string;
  descripcion: string | null;
  diasBase: number;
}

export default function EtapasPage() {
  const [etapas, setEtapas] = useState<Etapa[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Etapa | null>(null);
  const [form, setForm] = useState({ nombre: "", descripcion: "", diasBase: "" });
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await fetch("/api/etapas");
    setEtapas(await res.json());
  }

  useEffect(() => { load(); }, []);

  function openNew() {
    setEditing(null);
    setForm({ nombre: "", descripcion: "", diasBase: "" });
    setShowModal(true);
  }

  function openEdit(e: Etapa) {
    setEditing(e);
    setForm({ nombre: e.nombre, descripcion: e.descripcion ?? "", diasBase: String(e.diasBase) });
    setShowModal(true);
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setLoading(true);
    const url = editing ? `/api/etapas/${editing.id}` : "/api/etapas";
    const method = editing ? "PUT" : "POST";
    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, diasBase: Number(form.diasBase) }),
    });
    setShowModal(false);
    setLoading(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar esta etapa?")) return;
    await fetch(`/api/etapas/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Layers className="w-6 h-6 text-blue-600" />
          <h1 className="text-xl font-bold text-gray-800">Etapas de Filtros</h1>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nueva Etapa
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Nombre</th>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Descripción</th>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Días base</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {etapas.map((e) => (
              <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-medium text-gray-800">{e.nombre}</td>
                <td className="px-4 py-3 text-gray-500">{e.descripcion ?? "-"}</td>
                <td className="px-4 py-3">
                  <span className="bg-blue-50 text-blue-700 text-xs font-medium px-2 py-0.5 rounded-full">
                    {e.diasBase} días
                  </span>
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
            ))}
            {etapas.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                  No hay etapas definidas. Creá la primera.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal title={editing ? "Editar Etapa" : "Nueva Etapa"} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                required
                placeholder="ej: Membrana RO"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                placeholder="ej: Membrana de osmosis inversa 75 GPD"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Días base (factor 10) *
              </label>
              <input
                type="number"
                min="1"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.diasBase}
                onChange={(e) => setForm({ ...form, diasBase: e.target.value })}
                required
                placeholder="ej: 365"
              />
              <p className="text-xs text-gray-400 mt-1">
                Con factor 10 = {form.diasBase || "?"} días. Con factor 5 = {form.diasBase ? Math.round(Number(form.diasBase) * 5 / 10) : "?"} días.
              </p>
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
                {loading ? "Guardando..." : editing ? "Guardar cambios" : "Crear etapa"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
