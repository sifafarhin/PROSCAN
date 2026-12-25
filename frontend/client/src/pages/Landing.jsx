import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  ScanLine,
  ShieldCheck,
  FileCheck2,
  Brain,
  Activity,
  Database,
  ChevronRight,
} from "lucide-react";
import { Link } from "react-router-dom";

const pipeline = [
  {
    code: "01",
    title: "SEE",
    text: "Capture package evidence.",
    icon: ScanLine,
  },
  {
    code: "02",
    title: "READ",
    text: "Extract declarations with AI.",
    icon: Brain,
  },
  {
    code: "03",
    title: "CHECK",
    text: "Evaluate deterministic rules.",
    icon: ShieldCheck,
  },
  {
    code: "04",
    title: "PROVE",
    text: "Preserve visual evidence.",
    icon: FileCheck2,
  },
  {
    code: "05",
    title: "ACT",
    text: "Build inspection intelligence.",
    icon: Activity,
  },
];

const features = [
  {
    icon: Brain,
    title: "AI Vision",
    text: "Reads package panels and visible declarations.",
  },
  {
    icon: ShieldCheck,
    title: "Rule Engine",
    text: "Applies versioned deterministic compliance checks.",
  },
  {
    icon: FileCheck2,
    title: "Evidence First",
    text: "Keeps captured evidence attached to inspection.",
  },
  {
    icon: Database,
    title: "Inspection Intelligence",
    text: "Builds history and manufacturer risk signals.",
  },
];

export default function Landing() {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStage((value) => (value + 1) % 5);
    }, 1400);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen overflow-hidden bg-[#050507] text-zinc-100">

      <style>{`
        @keyframes proscanGrid {
          from {
            transform: translateY(0);
          }
          to {
            transform: translateY(42px);
          }
        }

        @keyframes proscanScan {
          0% {
            top: -8%;
            opacity: 0;
          }

          15% {
            opacity: 0.8;
          }

          50% {
            opacity: 1;
          }

          85% {
            opacity: 0.4;
          }

          100% {
            top: 108%;
            opacity: 0;
          }
        }

        @keyframes proscanPulse {
          0%,
          100% {
            opacity: 0.3;
          }

          50% {
            opacity: 1;
          }
        }
      `}</style>

      {/* BACKGROUND */}
      <div className="pointer-events-none fixed inset-0">

        <div
          className="absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(139,92,246,.22) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,.22) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            animation:
              "proscanGrid 8s linear infinite",
          }}
        />

        <div className="absolute left-1/2 top-[-220px] h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-violet-600/10 blur-[120px]" />

      </div>

      {/* HEADER */}
      <header className="relative z-10 border-b border-white/[0.06] bg-black/30 backdrop-blur-xl">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">

          <Link
            to="/"
            className="flex items-center gap-3"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/[0.08]">
              <ScanLine className="h-5 w-5 text-violet-300" />
            </div>

            <div>
              <div className="text-lg font-semibold">
                ProScan
              </div>

              <div className="text-[9px] uppercase tracking-[0.25em] text-zinc-600">
                Inspection OS
              </div>
            </div>
          </Link>

          <div className="hidden items-center gap-8 md:flex">

            <a
              href="#workflow"
              className="text-xs text-zinc-500 transition hover:text-white"
            >
              Workflow
            </a>

            <a
              href="#capabilities"
              className="text-xs text-zinc-500 transition hover:text-white"
            >
              Capabilities
            </a>

            <a
              href="#principle"
              className="text-xs text-zinc-500 transition hover:text-white"
            >
              Principle
            </a>

          </div>

          <div className="flex items-center gap-2">

            <Link
              to="/login"
              className="hidden px-4 py-2.5 text-xs text-zinc-400 transition hover:text-white sm:block"
            >
              Inspector Login
            </Link>

            <Link
              to="/scan"
              className="group flex items-center gap-2 rounded-lg border border-violet-400/30 bg-violet-500/10 px-4 py-2.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/20"
            >
              Start Inspection

              <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
            </Link>

          </div>

        </div>

      </header>

      {/* MAIN */}
      <main className="relative z-10">

        {/* HERO */}
        <section className="mx-auto grid max-w-7xl items-center gap-16 px-6 py-20 lg:grid-cols-[1.05fr_.95fr] lg:px-10 lg:py-28">

          <div>

            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.04] px-3 py-1.5">

              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />

              <span className="text-[9px] uppercase tracking-[0.22em] text-emerald-300">
                Inspection Network Online
              </span>

            </div>

            <p className="mb-4 text-[10px] uppercase tracking-[0.35em] text-violet-300">
              AI-Powered Legal Metrology Inspection Copilot
            </p>

            <h1 className="text-5xl font-semibold leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:text-7xl">

              Scan.

              <span className="text-violet-300">
                {" "}Check.
              </span>

              <br />

              Prove.

              <span className="text-zinc-500">
                {" "}Act.
              </span>

            </h1>

            <p className="mt-7 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">
              Turn packaged-commodity inspection into an
              evidence-first workflow — camera capture, AI
              extraction, deterministic rule evaluation and
              inspector confirmation.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">

              <Link
                to="/scan"
                className="group flex items-center justify-center gap-3 rounded-xl bg-violet-500 px-6 py-3.5 text-sm font-semibold shadow-[0_0_40px_rgba(139,92,246,.2)] transition hover:bg-violet-400"
              >
                Start Inspection

                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>

              <Link
                to="/login"
                className="flex items-center justify-center gap-2 rounded-xl border border-zinc-800 px-6 py-3.5 text-sm text-zinc-300 transition hover:bg-white/[0.04]"
              >
                Inspector Login

                <ChevronRight className="h-4 w-4" />
              </Link>

            </div>

          </div>

          {/* INSPECTION PREVIEW */}
          <div className="relative mx-auto w-full max-w-xl">

            <div className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-[#07070a] shadow-2xl">

              <div className="flex justify-between border-b border-white/[0.06] px-5 py-4">

                <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                  Live Inspection Console
                </span>

                <span className="text-[9px] text-emerald-400">
                  ● Operational
                </span>

              </div>

              <div className="relative aspect-[1.15] overflow-hidden bg-black">

                <div className="absolute inset-8 rounded-2xl border border-violet-400/30" />

                <div className="absolute inset-8">

                  {/* CORNERS */}

                  <div className="absolute left-0 top-0 h-7 w-7 border-l-2 border-t-2 border-violet-300" />

                  <div className="absolute right-0 top-0 h-7 w-7 border-r-2 border-t-2 border-violet-300" />

                  <div className="absolute bottom-0 left-0 h-7 w-7 border-b-2 border-l-2 border-violet-300" />

                  <div className="absolute bottom-0 right-0 h-7 w-7 border-b-2 border-r-2 border-violet-300" />

                  {/* SCAN GLOW */}

                  <div
                    className="absolute left-0 right-0 h-14 bg-gradient-to-b from-violet-400/20 to-transparent blur-md"
                    style={{
                      animation:
                        "proscanScan 2.7s ease-in-out infinite",
                    }}
                  />

                  {/* SCAN LINE */}

                  <div
                    className="absolute left-0 right-0 h-[2px] bg-violet-300 shadow-[0_0_18px_rgba(167,139,250,.95)]"
                    style={{
                      animation:
                        "proscanScan 2.7s ease-in-out infinite",
                    }}
                  />

                </div>

                <div className="absolute inset-0 flex items-center justify-center text-center">

                  <div>

                    <div className="text-[10px] uppercase tracking-[0.3em] text-violet-300">
                      Evidence Capture
                    </div>

                    <div className="mt-2 text-xs text-zinc-700">
                      Camera → AI → Rules → Proof
                    </div>

                  </div>

                </div>

                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between">

                  <div>

                    <div className="text-[8px] uppercase tracking-wider text-zinc-700">
                      Current Stage
                    </div>

                    <div className="text-sm font-semibold">
                      {pipeline[stage].title}
                    </div>

                  </div>

                  <div className="flex gap-1">

                    {pipeline.map((item, index) => (
                      <span
                        key={item.title}
                        className={`h-1.5 w-7 rounded-full ${
                          index <= stage
                            ? "bg-violet-400"
                            : "bg-zinc-800"
                        }`}
                      />
                    ))}

                  </div>

                </div>

              </div>

            </div>

          </div>

        </section>

        {/* WORKFLOW */}
        <section
          id="workflow"
          className="border-y border-white/[0.06] bg-white/[0.015]"
        >

          <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10">

            <p className="text-[9px] uppercase tracking-[0.3em] text-violet-300">
              Inspection Protocol
            </p>

            <h2 className="mt-2 text-3xl font-semibold">
              One continuous inspection chain.
            </h2>

            <div className="mt-10 grid overflow-hidden rounded-2xl border border-white/[0.07] md:grid-cols-5">

              {pipeline.map((item) => {

                const Icon = item.icon;

                return (
                  <div
                    key={item.title}
                    className="border-b border-white/[0.05] bg-[#08080b] p-6 md:border-b-0 md:border-r last:border-0"
                  >

                    <div className="flex justify-between text-zinc-700">

                      <span className="text-[9px]">
                        {item.code}
                      </span>

                      <Icon className="h-4 w-4" />

                    </div>

                    <b className="mt-8 block text-lg">
                      {item.title}
                    </b>

                    <p className="mt-2 text-xs leading-5 text-zinc-600">
                      {item.text}
                    </p>

                  </div>
                );
              })}

            </div>

          </div>

        </section>

        {/* CAPABILITIES */}
        <section
          id="capabilities"
          className="mx-auto max-w-7xl px-6 py-20 lg:px-10"
        >

          <p className="text-[9px] uppercase tracking-[0.3em] text-violet-300">
            Core Capabilities
          </p>

          <h2 className="mt-2 text-3xl font-semibold">
            Built for field inspection.
          </h2>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            {features.map((feature) => {

              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 transition hover:border-violet-400/20"
                >

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/[0.06]">

                    <Icon className="h-4 w-4 text-violet-300" />

                  </div>

                  <b className="mt-7 block text-sm">
                    {feature.title}
                  </b>

                  <p className="mt-2 text-xs leading-5 text-zinc-600">
                    {feature.text}
                  </p>

                </div>
              );
            })}

          </div>

        </section>

        {/* PRINCIPLE */}
        <section
          id="principle"
          className="mx-auto max-w-7xl px-6 pb-20 lg:px-10"
        >

          <div className="rounded-3xl border border-violet-400/15 bg-violet-500/[0.05] p-8 sm:p-12">

            <p className="text-[9px] uppercase tracking-[0.3em] text-violet-300">
              Core Principle
            </p>

            <h2 className="mt-5 text-3xl font-semibold">

              AI sees.

              <br />

              <span className="text-violet-300">
                Rule Engine decides.
              </span>

              <br />

              Inspector confirms.

            </h2>

            <Link
              to="/scan"
              className="mt-7 inline-flex items-center gap-2 rounded-xl border border-violet-300/25 px-5 py-3 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/10"
            >
              Enter Inspection Console

              <ArrowRight className="h-4 w-4" />

            </Link>

          </div>

        </section>

      </main>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-white/[0.06] px-6 py-7 text-center text-[9px] uppercase tracking-[0.2em] text-zinc-700">
        ProScan · Inspection OS · Scan. Check. Prove. Act.
      </footer>

    </div>
  );
}