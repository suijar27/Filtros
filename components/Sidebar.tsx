"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Droplets,
  LayoutDashboard,
  Users,
  Layers,
  Settings,
  Wrench,
  ClipboardList,
  LogOut,
  ChevronRight,
} from "lucide-react";

const adminLinks = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/etapas", label: "Etapas", icon: Layers },
  { href: "/tipos-equipo", label: "Tipos de Equipo", icon: Settings },
  { href: "/equipos", label: "Equipos", icon: Wrench },
  { href: "/ordenes", label: "Órdenes de Servicio", icon: ClipboardList },
];

const tecnicoLinks = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/ordenes", label: "Mis Órdenes", icon: ClipboardList },
];

export default function Sidebar({
  role,
  userName,
}: {
  role: string;
  userName: string;
}) {
  const pathname = usePathname();
  const links = role === "ADMIN" ? adminLinks : tecnicoLinks;

  return (
    <aside className="w-60 bg-gray-900 text-white flex flex-col">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-700">
        <div className="bg-blue-500 rounded-lg p-1.5">
          <Droplets className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="font-bold text-sm leading-tight">AquaFilter</p>
          <p className="text-xs text-gray-400">Gestión de Filtros</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 space-y-0.5 px-2">
        {links.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/dashboard"
              ? pathname === href
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors group ${
                active
                  ? "bg-blue-600 text-white"
                  : "text-gray-400 hover:bg-gray-800 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1">{label}</span>
              {active && <ChevronRight className="w-3 h-3 opacity-70" />}
            </Link>
          );
        })}
      </nav>

      {/* User / logout */}
      <div className="border-t border-gray-700 px-3 py-3">
        <div className="px-3 py-1.5 mb-1">
          <p className="text-xs font-medium text-white truncate">{userName}</p>
          <p className="text-xs text-gray-400">
            {role === "ADMIN" ? "Administrador" : "Técnico"}
          </p>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
