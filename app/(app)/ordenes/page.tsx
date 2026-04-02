"use client";

import { useEffect, useState } from "react";
import { Plus, ClipboardList, ChevronDown, ChevronUp, Trash2, Save } from "lucide-react";
import Modal from "@/components/Modal";
import { formatDate, estadoColor, estadoLabel, tipoOrdenLabel } from "@/lib/utils";
import { useSession } from "next-auth/react";

interface Etapa {
  id: string;
  nombre: string;
}

interface EquipoEtapa {
  etapaId: string;
  etapa: Etapa;
}

interface Cliente {
  id: string;
  nombre: string;
}

interface TipoEquipo {
  nombre: string;
}

interface Equipo {
  id: string;
  serie: string | null;
  cliente: Cliente;
  tipoEquipo: TipoEquipo;
  etapas: EquipoEtapa[];
}

interface OrdenItem {
  id: string;
  etapaId: string | null;
  accion: string;
  descripcion: string | null;
  repuesto: string | null;
  etapa: Etapa | null;
}

interface User {
  id: string;
  nombre: string;
  role: string;
}

interface OrdenServicio {
  id: string;
  tipo: string;
  estado: string;
  descripcion: string | null;
  notas: string | null;
  createdAt: string;
  fechaCierre: string | null;
  equipo: Equipo;
  creadoPor: User;
  asignadoA: User | null;
  items: OrdenItem[];
}

const TIPOS_ORDEN = ["MANTENIMIENTO", "RECLAMO", "REPARACION"];
const ACCIONES = ["Cambio de filtro", "Reparación", "Reemplazo de repuesto", "Limpieza", "Revisión"];

export default function OrdenesPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [tecnicos, setTecnicos] = useState<User[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filtroEstado, setFiltroEstado] = useState("ABIERTO");
  const [loading, setLoading] = useState(false);

  // Form nueva orden
  const [form, setForm] = useState({
    equipoId: "",
    tipo: "MANTENIMIENTO",
    descripcion: "",
    asignadoAId: "",
  });

  // Items técnico
  const [editingOrden, setEditingOrden] = useState<OrdenServicio | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editItems, setEditItems] = useState<{ etapaId: string; accion: string; descripcion: string; repuesto: string }[]>([]);
  const [editNotas, setEditNotas] = useState("");
  const [editEstado, setEditEstado] = useState("ABIERTO");
  const [editAsignado, setEditAsignado] = useState("");

  async function load() {
    const url = filtroEstado === "TODOS" ? "/api/ordenes" : `/api/ordenes?estado=${filtroEstado}`;
    const res = await fetch(url);
    setOrdenes(await res.json());
  }

  useEffect(() => { load(); }, [filtroEstado]);

  useEffect(() => {
    if (isAdmin) {
      Promise.all([fetch("/api/equipos"), fetch("/api/users")]).then(
        async ([eqRes, usRes]) => {
          setEquipos(await eqRes.json());
          setTecnicos(await usRes.json());
        }
      );
    }
  }, [isAdmin]);

  async function handleCreateOrden(ev: React.FormEvent) {
    ev.preventDefault();
    setLoading(true);
    await fetch("/api/ordenes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, asignadoAId: form.asignadoAId || null }),
    });
    setShowModal(false);
    setLoading(false);
    load();
  }

  function openEdit(orden: OrdenServicio) {
    setEditingOrden(orden);
    setEditNotas(orden.notas ?? "");
    setEditEstado(orden.estado);
    setEditAsignado(orden.asignadoA?.id ?? "");
    setEditItems(
      orden.items.map((it) => ({
        etapaId: it.etapaId ?? "",
        accion: it.accion,
        descripcion: it.descripcion ?? "",
        repuesto: it.repuesto ?? "",
      }))
    );
    setShowEditModal(true);
  }

  function addItem() {
    setEditItems((prev) => [...prev, { etapaId: "", accion: "Cambio de filtro", descripcion: "", repuesto: "" }]);
  }

  function removeItem(idx: number) {
    setEditItems((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSaveOrden(ev: React.FormEvent) {
    ev.preventDefault();
    if (!editingOrden) return;
    setLoading(true);
    await fetch(`/api/ordenes/${editingOrden.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        estado: editEstado,
        notas: editNotas,
        asignadoAId: editAsignado || null,
        items: editItems.filter((it) => it.accion),
      }),
    });
    setShowEditModal(false);
    setLoading(false);
    load();
  }

  const estadoTabs = ["ABIERTO", "CERRADO", "FACTURADO", "TODOS"];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <ClipboardList className="w-6 h-6 text-blue-600" />
          <h1 className="text-xl font-bold text-gray-800">
            {isAdmin ? "Órdenes de Servicio" : "Mis Órdenes"}
          </h1>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nueva Orden
          </button>
        )}
      </div>

      {/* Filtros de estado */}
      <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1 w-fit">
        {estadoTabs.map((e) => (
          <button
            key={e}
            onClick={() => setFiltroEstado(e)}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              filtroEstado === e
                ? "bg-white text-gray-800 shadow-sm font-medium"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {e === "TODOS" ? "Todos" : estadoLabel(e)}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {ordenes.map((o) => (
          <div key={o.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div
              className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-gray-50 transition-colors"
              onClick={() => setExpanded(expanded === o.id ? null : o.id)}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${estadoColor(o.estado)}`}>
                    {estadoLabel(o.estado)}
                  </span>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                    {tipoOrdenLabel(o.tipo)}
                  </span>
                </div>
                <p className="font-medium text-gray-800 mt-1 truncate">
                  {o.equipo.cliente.nombre} · {o.equipo.tipoEquipo.nombre}
                  {o.equipo.serie ? ` (${o.equipo.serie})` : ""}
                </p>
                {o.descripcion && (
                  <p className="text-sm text-gray-500 truncate">{o.descripcion}</p>
                )}
              </div>
              <div className="text-right flex-shrink-0 text-xs text-gray-400">
                <p>{formatDate(o.createdAt)}</p>
                {o.asignadoA && <p className="mt-0.5">Técnico: {o.asignadoA.nombre}</p>}
              </div>
              {expanded === o.id ? (
                <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
              )}
            </div>

            {expanded === o.id && (
              <div className="border-t border-gray-100 px-5 py-4 bg-gray-50 space-y-3">
                {o.items.length > 0 ? (
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wider mb-2">
                      Trabajos realizados
                    </p>
                    <div className="space-y-1.5">
                      {o.items.map((item) => (
                        <div key={item.id} className="flex items-start gap-2 text-sm">
                          <span className="bg-blue-100 text-blue-700 text-xs px-1.5 py-0.5 rounded mt-0.5 whitespace-nowrap">
                            {item.accion}
                          </span>
                          <div>
                            {item.etapa && <span className="text-gray-600">{item.etapa.nombre} · </span>}
                            {item.descripcion && <span className="text-gray-500">{item.descripcion}</span>}
                            {item.repuesto && (
                              <span className="text-gray-400 text-xs"> [Repuesto: {item.repuesto}]</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">Sin trabajos registrados aún</p>
                )}

                {o.notas && (
                  <div>
                    <p className="text-xs font-medium text-gray-600 uppercase tracking-wider mb-1">Notas</p>
                    <p className="text-sm text-gray-600">{o.notas}</p>
                  </div>
                )}

                {o.fechaCierre && (
                  <p className="text-xs text-gray-400">Cerrada: {formatDate(o.fechaCierre)}</p>
                )}

                {(o.estado === "ABIERTO" || isAdmin) && (
                  <button
                    onClick={() => openEdit(o)}
                    className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    <Save className="w-4 h-4" />
                    {isAdmin ? "Editar orden" : "Registrar trabajo"}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        {ordenes.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
            No hay órdenes {filtroEstado !== "TODOS" ? estadoLabel(filtroEstado).toLowerCase() + "s" : ""}.
          </div>
        )}
      </div>

      {/* Modal nueva orden (admin) */}
      {showModal && (
        <Modal title="Nueva Orden de Servicio" onClose={() => setShowModal(false)}>
          <form onSubmit={handleCreateOrden} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Equipo *</label>
              <select
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.equipoId}
                onChange={(e) => setForm({ ...form, equipoId: e.target.value })}
                required
              >
                <option value="">— Seleccionar equipo —</option>
                {equipos.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.cliente.nombre} · {eq.tipoEquipo.nombre}
                    {eq.serie ? ` (${eq.serie})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo *</label>
              <select
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              >
                {TIPOS_ORDEN.map((t) => (
                  <option key={t} value={t}>{tipoOrdenLabel(t)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción del problema</label>
              <textarea
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={3}
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                placeholder="Describí el motivo del servicio..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Asignar técnico</label>
              <select
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.asignadoAId}
                onChange={(e) => setForm({ ...form, asignadoAId: e.target.value })}
              >
                <option value="">— Sin asignar —</option>
                {tecnicos
                  .filter((u) => u.role === "TECNICO")
                  .map((u) => (
                    <option key={u.id} value={u.id}>{u.nombre}</option>
                  ))}
              </select>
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
                {loading ? "Creando..." : "Crear orden"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal editar/completar orden */}
      {showEditModal && editingOrden && (
        <Modal
          title={isAdmin ? "Editar Orden" : "Registrar Trabajo"}
          onClose={() => setShowEditModal(false)}
        >
          <form onSubmit={handleSaveOrden} className="space-y-4">
            {isAdmin && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={editEstado}
                    onChange={(e) => setEditEstado(e.target.value)}
                  >
                    <option value="ABIERTO">Abierto</option>
                    <option value="CERRADO">Cerrado</option>
                    <option value="FACTURADO">Facturado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Técnico asignado</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={editAsignado}
                    onChange={(e) => setEditAsignado(e.target.value)}
                  >
                    <option value="">— Sin asignar —</option>
                    {tecnicos
                      .filter((u) => u.role === "TECNICO")
                      .map((u) => (
                        <option key={u.id} value={u.id}>{u.nombre}</option>
                      ))}
                  </select>
                </div>
              </>
            )}

            {/* Items de trabajo */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700">Trabajos realizados</label>
                <button
                  type="button"
                  onClick={addItem}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Agregar
                </button>
              </div>

              <div className="space-y-3">
                {editItems.map((item, idx) => (
                  <div key={idx} className="border border-gray-200 rounded-lg p-3 space-y-2">
                    <div className="flex gap-2">
                      <select
                        className="flex-1 border border-gray-300 rounded-md px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={item.accion}
                        onChange={(e) => {
                          const copy = [...editItems];
                          copy[idx] = { ...copy[idx], accion: e.target.value };
                          setEditItems(copy);
                        }}
                      >
                        {ACCIONES.map((a) => <option key={a} value={a}>{a}</option>)}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {item.accion === "Cambio de filtro" && (
                      <select
                        className="w-full border border-gray-300 rounded-md px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={item.etapaId}
                        onChange={(e) => {
                          const copy = [...editItems];
                          copy[idx] = { ...copy[idx], etapaId: e.target.value };
                          setEditItems(copy);
                        }}
                      >
                        <option value="">— Seleccionar etapa —</option>
                        {editingOrden.equipo.etapas.map((ee) => (
                          <option key={ee.etapaId} value={ee.etapaId}>
                            {ee.etapa.nombre}
                          </option>
                        ))}
                      </select>
                    )}

                    <input
                      className="w-full border border-gray-300 rounded-md px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Descripción (opcional)"
                      value={item.descripcion}
                      onChange={(e) => {
                        const copy = [...editItems];
                        copy[idx] = { ...copy[idx], descripcion: e.target.value };
                        setEditItems(copy);
                      }}
                    />

                    <input
                      className="w-full border border-gray-300 rounded-md px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Repuesto utilizado (opcional)"
                      value={item.repuesto}
                      onChange={(e) => {
                        const copy = [...editItems];
                        copy[idx] = { ...copy[idx], repuesto: e.target.value };
                        setEditItems(copy);
                      }}
                    />
                  </div>
                ))}
                {editItems.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-2">
                    Sin trabajos. Hacé clic en Agregar.
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notas internas</label>
              <textarea
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={2}
                value={editNotas}
                onChange={(e) => setEditNotas(e.target.value)}
                placeholder="Notas del técnico..."
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="flex-1 border border-gray-300 text-gray-700 text-sm font-medium py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 rounded-lg transition-colors disabled:opacity-60"
              >
                {loading ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
