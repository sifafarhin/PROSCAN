import { motion } from "framer-motion";
import {
  LayoutDashboard,
  ScanLine,
  ClipboardCheck,
  BarChart3,
  Factory,
  FileText,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { BRAND } from "../../config/brand";

const navigation = [
  {
    label: "Overview",
    path: "/",
    icon: LayoutDashboard,
  },
  {
    label: "New Inspection",
    path: "/scan",
    icon: ScanLine,
  },
  {
    label: "Inspections",
    path: "/inspections",
    icon: ClipboardCheck,
  },
  {
    label: "Analytics",
    path: "/analytics",
    icon: BarChart3,
  },
  {
    label: "Manufacturers",
    path: "/manufacturers",
    icon: Factory,
  },
  {
    label: "Reports",
    path: "/reports",
    icon: FileText,
  },
];

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 z-50 flex h-screen w-[250px] flex-col border-r border-white/[0.07] bg-[#08090d]/95 backdrop-blur-xl">
      {/* Brand */}
      <div className="flex h-[82px] items-center gap-3 border-b border-white/[0.06] px-6">
        <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.04]">
          <img
            src={BRAND.logo}
            alt="ProScan"
            className="h-full w-full object-cover"
          />

          <div className="absolute inset-0 bg-black/10" />
        </div>

        <div>
          <h1 className="text-[17px] font-semibold tracking-tight text-white">
            {BRAND.name}
          </h1>

          <p className="text-[9px] uppercase tracking-[0.18em] text-zinc-500">
            Inspection OS
          </p>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 px-3 py-6">
        <p className="mb-3 px-3 text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-600">
          Command Center
        </p>

        <nav className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className="relative block"
              >
                {({ isActive }) => (
                  <motion.div
                    whileHover={{ x: 3 }}
                    transition={{ duration: 0.2 }}
                    className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                      isActive
                        ? "bg-white/[0.07] text-white"
                        : "text-zinc-500 hover:bg-white/[0.035] hover:text-zinc-200"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeNav"
                        className="absolute left-0 h-6 w-[2px] rounded-full bg-indigo-400"
                      />
                    )}

                    <Icon
                      size={17}
                      strokeWidth={1.8}
                      className={
                        isActive
                          ? "text-indigo-300"
                          : "text-zinc-600 group-hover:text-zinc-300"
                      }
                    />

                    <span>{item.label}</span>

                    {item.label === "New Inspection" && (
                      <span className="ml-auto rounded-md border border-indigo-400/20 bg-indigo-400/10 px-1.5 py-0.5 text-[9px] font-medium text-indigo-300">
                        LIVE
                      </span>
                    )}
                  </motion.div>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom */}
      <div className="border-t border-white/[0.06] p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-500 hover:bg-white/[0.035] hover:text-zinc-200">
          <Settings size={17} />
          <span className="text-sm">Settings</span>
        </div>

        <div className="rounded-xl border border-emerald-400/10 bg-emerald-400/[0.04] p-3">
          <div className="flex items-center gap-2">
            <ShieldCheck size={15} className="text-emerald-400" />

            <span className="text-[11px] font-medium text-zinc-300">
              Inspection Engine
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />

            <span className="text-[10px] text-emerald-400">
              Operational
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}