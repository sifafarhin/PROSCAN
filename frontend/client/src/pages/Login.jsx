import React, { useState } from "react";

import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  ScanLine,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

export default function Login() {

  const navigate = useNavigate();

  const [inspectorId, setInspectorId] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [error, setError] =
    useState("");

  function handleSubmit(event) {

    event.preventDefault();

    setError("");

    /*
     * Demo authentication for SIH prototype.
     *
     * This does NOT claim production security.
     * Later this can be connected to your backend auth.
     */

    if (
      !inspectorId.trim() ||
      !password.trim()
    ) {

      setError(
        "Enter inspector ID and access key."
      );

      return;
    }

    localStorage.setItem(
      "proscan_session",
      JSON.stringify({
        inspectorId:
          inspectorId.trim(),

        authenticated: true,

        signedInAt:
          new Date().toISOString(),
      })
    );

    navigate("/dashboard");
  }

  return (
    <div className="min-h-screen overflow-hidden bg-[#050507] text-zinc-100">

      <style>{`

        @keyframes proscanLoginGrid {

          from {
            transform: translateY(0);
          }

          to {
            transform: translateY(44px);
          }

        }

        @keyframes proscanLoginBeam {

          0% {
            top: -10%;
            opacity: 0;
          }

          20% {
            opacity: 0.8;
          }

          50% {
            opacity: 1;
          }

          100% {
            top: 110%;
            opacity: 0;
          }

        }

      `}</style>

      {/* BACKGROUND */}

      <div className="pointer-events-none fixed inset-0">

        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(139,92,246,.2) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,.2) 1px, transparent 1px)",
            backgroundSize:
              "44px 44px",

            animation:
              "proscanLoginGrid 8s linear infinite",
          }}
        />

        <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-600/[0.07] blur-[130px]" />

      </div>

      <div className="relative z-10 flex min-h-screen flex-col">

        {/* HEADER */}

        <header className="border-b border-white/[0.06] bg-black/30 backdrop-blur-xl">

          <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5 lg:px-10">

            <Link
              to="/"
              className="flex items-center gap-3"
            >

              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/[0.08]">

                <ScanLine className="h-5 w-5 text-violet-300" />

              </div>

              <div>

                <div className="text-base font-semibold">
                  ProScan
                </div>

                <div className="text-[8px] uppercase tracking-[0.25em] text-zinc-600">
                  Inspection OS
                </div>

              </div>

            </Link>

            <Link
              to="/"
              className="text-xs text-zinc-600 transition hover:text-zinc-300"
            >
              Back to ProScan
            </Link>

          </div>

        </header>

        {/* LOGIN */}

        <main className="flex flex-1 items-center justify-center px-6 py-12">

          <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/[0.08] bg-[#07070a]/95 shadow-2xl lg:grid-cols-[1fr_460px]">

            {/* LEFT SIDE */}

            <div className="relative hidden overflow-hidden border-r border-white/[0.06] p-10 lg:block">

              <div className="absolute inset-0 bg-gradient-to-br from-violet-500/[0.08] via-transparent to-transparent" />

              <div className="relative flex h-full flex-col justify-between">

                <div>

                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.04] px-3 py-1.5">

                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />

                    <span className="text-[8px] uppercase tracking-[0.22em] text-emerald-300">
                      Secure Inspection Network
                    </span>

                  </div>

                  <h1 className="mt-10 text-4xl font-semibold leading-tight">

                    Welcome back,

                    <br />

                    <span className="text-violet-300">
                      Inspector.
                    </span>

                  </h1>

                  <p className="mt-5 max-w-sm text-sm leading-6 text-zinc-600">

                    Enter the ProScan command
                    center to capture evidence,
                    review findings and monitor
                    inspection intelligence.

                  </p>

                </div>

                {/* SYSTEM STATUS */}

                <div className="relative mt-16 overflow-hidden rounded-2xl border border-violet-400/15 bg-black/60 p-6">

                  <div
                    className="absolute left-0 right-0 h-10 bg-violet-400/10 blur-md"
                    style={{
                      animation:
                        "proscanLoginBeam 3s ease-in-out infinite",
                    }}
                  />

                  <div className="relative">

                    <div className="text-[8px] uppercase tracking-[0.25em] text-zinc-700">
                      System Status
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-3">

                      <StatusBox
                        label="ENGINE"
                      />

                      <StatusBox
                        label="EVIDENCE"
                      />

                      <StatusBox
                        label="RULES"
                      />

                    </div>

                    <div className="mt-5 flex items-center gap-2 text-[8px] uppercase tracking-[0.18em] text-zinc-700">

                      <ShieldCheck className="h-3 w-3 text-violet-400" />

                      Evidence-first inspection workflow

                    </div>

                  </div>

                </div>

              </div>

            </div>

            {/* RIGHT SIDE */}

            <div className="p-7 sm:p-10">

              <div className="mx-auto max-w-sm">

                <p className="text-[9px] uppercase tracking-[0.28em] text-violet-300">
                  Inspector Access
                </p>

                <h2 className="mt-2 text-2xl font-semibold">
                  Sign in to continue
                </h2>

                <p className="mt-2 text-xs leading-5 text-zinc-600">
                  Use your inspector credentials
                  to access the command center.
                </p>

                <form
                  onSubmit={handleSubmit}
                  className="mt-8 space-y-5"
                >

                  {/* INSPECTOR ID */}

                  <div>

                    <label className="mb-2 block text-[9px] uppercase tracking-[0.2em] text-zinc-600">
                      Inspector ID
                    </label>

                    <div className="relative">

                      <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-700" />

                      <input
                        value={inspectorId}
                        onChange={(event) =>
                          setInspectorId(
                            event.target.value
                          )
                        }
                        placeholder="INSPECTOR-001"
                        autoComplete="username"
                        className="w-full rounded-xl border border-zinc-800 bg-black/40 py-3.5 pl-11 pr-4 text-sm text-zinc-200 outline-none placeholder:text-zinc-800 transition focus:border-violet-400/40 focus:ring-2 focus:ring-violet-400/10"
                      />

                    </div>

                  </div>

                  {/* PASSWORD */}

                  <div>

                    <label className="mb-2 block text-[9px] uppercase tracking-[0.2em] text-zinc-600">
                      Access Key
                    </label>

                    <div className="relative">

                      <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-700" />

                      <input
                        type={
                          showPassword
                            ? "text"
                            : "password"
                        }
                        value={password}
                        onChange={(event) =>
                          setPassword(
                            event.target.value
                          )
                        }
                        placeholder="••••••••••••"
                        autoComplete="current-password"
                        className="w-full rounded-xl border border-zinc-800 bg-black/40 py-3.5 pl-11 pr-12 text-sm text-zinc-200 outline-none placeholder:text-zinc-800 transition focus:border-violet-400/40 focus:ring-2 focus:ring-violet-400/10"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowPassword(
                            (value) => !value
                          )
                        }
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-700 transition hover:text-zinc-300"
                      >

                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}

                      </button>

                    </div>

                  </div>

                  {/* ERROR */}

                  {error && (
                    <div className="rounded-xl border border-red-400/20 bg-red-400/[0.04] px-4 py-3 text-xs text-red-300">
                      {error}
                    </div>
                  )}

                  {/* SUBMIT */}

                  <button
                    type="submit"
                    className="group flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_0_35px_rgba(139,92,246,.18)] transition hover:bg-violet-400"
                  >

                    Enter Command Center

                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />

                  </button>

                </form>

                {/* NOTICE */}

                <div className="mt-8 border-t border-white/[0.06] pt-6">

                  <div className="flex items-start gap-3">

                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />

                    <p className="text-[10px] leading-5 text-zinc-700">

                      Prototype authentication for
                      the SIH demonstration. Production
                      deployment should connect this
                      layer to verified backend
                      authentication.

                    </p>

                  </div>

                </div>

                <div className="mt-7 text-center">

                  <Link
                    to="/"
                    className="text-[10px] uppercase tracking-[0.18em] text-zinc-700 transition hover:text-zinc-400"
                  >
                    Scan. Check. Prove. Act.
                  </Link>

                </div>

              </div>

            </div>

          </div>

        </main>

      </div>

    </div>
  );
}

function StatusBox({ label }) {

  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">

      <div className="text-[7px] uppercase tracking-[0.18em] text-zinc-700">
        {label}
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-[9px] font-medium text-emerald-300">

        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

        ACTIVE

      </div>

    </div>
  );
}