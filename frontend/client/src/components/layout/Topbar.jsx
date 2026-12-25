import {
  Bell,
  Search,
  Wifi,
} from "lucide-react";

export default function Topbar() {
  return (
    <header className="sticky top-0 z-40 flex h-[70px] items-center justify-between border-b border-white/[0.06] bg-[#050608]/80 px-8 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-full border border-emerald-400/10 bg-emerald-400/[0.04] px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />

          <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-emerald-400">
            System Online
          </span>
        </div>

        <div className="hidden text-[11px] text-zinc-600 md:block">
          ProScan / Inspection Network
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 md:flex">
          <Search size={15} className="text-zinc-600" />
          <input
            placeholder="Search inspections..."
            className="w-40 bg-transparent text-xs text-zinc-300 outline-none placeholder:text-zinc-700"
          />
          <span className="rounded border border-white/[0.08] px-1.5 py-0.5 text-[9px] text-zinc-600">
            /
          </span>
        </div>

        <button className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.025] text-zinc-500 transition hover:border-white/10 hover:text-white">
          <Bell size={16} />

          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-indigo-400" />
        </button>

        <div className="flex items-center gap-3 border-l border-white/[0.07] pl-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-indigo-400/20 bg-indigo-400/10 text-xs font-semibold text-indigo-300">
            IN
          </div>

          <div className="hidden sm:block">
            <p className="text-xs font-medium text-zinc-200">
              Inspector
            </p>

            <p className="text-[9px] uppercase tracking-wider text-zinc-600">
              Field Unit
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}