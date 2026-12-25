import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  ScanLine,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  ShieldAlert,
  Activity,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:5003`;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getItems(inspection) {
  return Array.isArray(inspection?.items)
    ? inspection.items
    : [];
}

function getFindings(item) {
  if (Array.isArray(item?.findings)) {
    return item.findings;
  }

  if (Array.isArray(item?.analysis?.findings)) {
    return item.analysis.findings;
  }

  if (Array.isArray(item?.compliance?.findings)) {
    return item.compliance.findings;
  }

  return [];
}

function getScore(item) {
  const score =
    item?.compliance?.score ??
    item?.score ??
    item?.complianceScore;

  if (
    typeof score !== "number" ||
    !Number.isFinite(score)
  ) {
    return null;
  }

  return score;
}

function getStatus(item) {
  return String(
    item?.compliance?.status ||
      item?.status ||
      ""
  ).toUpperCase();
}

function getProductName(item) {
  return (
    item?.productName ||
    item?.product ||
    item?.declarations?.commonGenericName ||
    item?.declarations?.productName ||
    item?.analysis?.declarations?.commonGenericName ||
    item?.analysis?.productName ||
    "Packaged Commodity"
  );
}

function getManufacturer(item) {
  return (
    item?.declarations?.manufacturer ||
    item?.manufacturer ||
    item?.analysis?.declarations?.manufacturer ||
    item?.analysis?.manufacturer ||
    "Unknown Manufacturer"
  );
}

function getInspectionId(inspection) {
  return (
    inspection?.inspectionId ||
    inspection?.id ||
    inspection?._id ||
    "UNKNOWN"
  );
}

function formatRelativeTime(date) {
  if (!date) {
    return "Unknown time";
  }

  const timestamp = new Date(date).getTime();

  if (Number.isNaN(timestamp)) {
    return "Unknown time";
  }

  const difference =
    Date.now() - timestamp;

  const minutes = Math.floor(
    difference / 60000
  );

  if (minutes < 1) {
    return "Just now";
  }

  if (minutes < 60) {
    return `${minutes} min ago`;
  }

  const hours = Math.floor(
    minutes / 60
  );

  if (hours < 24) {
    return `${hours} hr ago`;
  }

  const days = Math.floor(
    hours / 24
  );

  if (days < 7) {
    return `${days} day${days === 1 ? "" : "s"} ago`;
  }

  return new Date(
    timestamp
  ).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

function getDisplayStatus(item) {
  const status = getStatus(item);

  if (
    status === "COMPLIANT" ||
    status === "PASS"
  ) {
    return "Compliant";
  }

  if (
    status === "REVIEW_REQUIRED" ||
    status === "REVIEW"
  ) {
    return "Review";
  }

  if (
    status === "NON_COMPLIANT" ||
    status === "VIOLATION" ||
    status === "FAIL"
  ) {
    return "Violation";
  }

  const findings = getFindings(item);

  if (findings.length > 0) {
    return "Violation";
  }

  return "Review";
}

/* -------------------------------------------------------------------------- */
/* Dashboard                                                                  */
/* -------------------------------------------------------------------------- */

export default function Dashboard() {
  const [inspections, setInspections] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    let mounted = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/inspections`
        );

        if (!response.ok) {
          throw new Error(
            `Server returned ${response.status}`
          );
        }

        const data =
          await response.json();

        if (!mounted) {
          return;
        }

        setInspections(
          Array.isArray(data?.inspections)
            ? data.inspections
            : []
        );
      } catch (err) {
        console.error(
          "[Dashboard] Failed to load inspections:",
          err
        );

        if (mounted) {
          setError(
            "Unable to load live inspection data."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    /*
     * Refresh the dashboard periodically so
     * newly completed mobile inspections appear.
     */
    const interval = setInterval(
      loadDashboard,
      15000
    );

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Real dashboard calculations                                            */
  /* ---------------------------------------------------------------------- */

  const dashboardData = useMemo(() => {
    let totalViolations = 0;

    let compliantInspections = 0;

    let reviewRequired = 0;

    let totalScores = 0;

    let scoreCount = 0;

    const manufacturerViolations =
      new Map();

    let missingDeclarations = 0;

    let unreadableText = 0;

    let mrpIssues = 0;

    inspections.forEach(
      (inspection) => {
        const items =
          getItems(inspection);

        let hasViolation = false;

        let hasCompliantResult = false;

        let needsReview = false;

        items.forEach((item) => {
          const findings =
            getFindings(item);

          totalViolations +=
            findings.length;

          if (findings.length > 0) {
            hasViolation = true;
          }

          const score =
            getScore(item);

          if (score !== null) {
            totalScores += score;
            scoreCount += 1;
          }

          const status =
            getStatus(item);

          if (
            status === "COMPLIANT" ||
            status === "PASS"
          ) {
            hasCompliantResult = true;
          }

          if (
            status === "REVIEW_REQUIRED" ||
            status === "REVIEW" ||
            status === "NON_COMPLIANT" ||
            status === "VIOLATION"
          ) {
            needsReview = true;
          }

          const manufacturer =
            getManufacturer(item);

          const manufacturerName =
            String(
              manufacturer || ""
            ).trim() ||
            "Unknown Manufacturer";

          if (
            !manufacturerViolations.has(
              manufacturerName
            )
          ) {
            manufacturerViolations.set(
              manufacturerName,
              0
            );
          }

          manufacturerViolations.set(
            manufacturerName,
            manufacturerViolations.get(
              manufacturerName
            ) + findings.length
          );

          /*
           * Try to identify common finding
           * categories from the actual finding
           * text/rule information.
           */
          findings.forEach((finding) => {
            const text =
              typeof finding === "string"
                ? finding
                : [
                    finding?.title,
                    finding?.message,
                    finding?.description,
                    finding?.rule,
                  ]
                    .filter(Boolean)
                    .join(" ");

            const normalized =
              String(text).toLowerCase();

            if (
              normalized.includes(
                "missing"
              ) &&
              normalized.includes(
                "declaration"
              )
            ) {
              missingDeclarations += 1;
            }

            if (
              normalized.includes(
                "unreadable"
              ) ||
              normalized.includes(
                "illegible"
              ) ||
              normalized.includes(
                "readability"
              )
            ) {
              unreadableText += 1;
            }

            if (
              normalized.includes("mrp") ||
              normalized.includes(
                "maximum retail"
              )
            ) {
              mrpIssues += 1;
            }
          });
        });

        if (
          hasCompliantResult &&
          !hasViolation
        ) {
          compliantInspections += 1;
        }

        if (
          needsReview ||
          hasViolation
        ) {
          reviewRequired += 1;
        }
      }
    );

    /*
     * If the rule engine is already producing
     * explicit scores, use their average.
     */
    const averageScore =
      scoreCount > 0
        ? totalScores / scoreCount
        : null;

    /*
     * Compliance rate is based on actual
     * completed records.
     */
    const complianceRate =
      inspections.length > 0
        ? (
            (compliantInspections /
              inspections.length) *
            100
          ).toFixed(1)
        : "0.0";

    /*
     * A manufacturer with violations appearing
     * in multiple inspections counts as a
     * repeat violation.
     */
    const manufacturerInspectionMap =
      new Map();

    inspections.forEach(
      (inspection) => {
        const seenInInspection =
          new Set();

        getItems(inspection).forEach(
          (item) => {
            const manufacturer =
              getManufacturer(item);

            const name =
              String(
                manufacturer || ""
              ).trim() ||
              "Unknown Manufacturer";

            const findings =
              getFindings(item);

            if (findings.length > 0) {
              seenInInspection.add(name);
            }
          }
        );

        seenInInspection.forEach(
          (manufacturer) => {
            manufacturerInspectionMap.set(
              manufacturer,
              (
                manufacturerInspectionMap.get(
                  manufacturer
                ) || 0
              ) + 1
            );
          }
        );
      }
    );

    const repeatViolations =
      Array.from(
        manufacturerInspectionMap.values()
      ).filter(
        (count) => count >= 2
      ).length;

    /*
     * Risk index:
     *
     * This is derived from actual inspection
     * findings instead of a fake fixed number.
     */
    const totalInspections =
      inspections.length;

    const violationRate =
      totalInspections > 0
        ? totalViolations /
          totalInspections
        : 0;

    const riskIndex = Math.min(
      100,
      Math.round(
        violationRate * 15 +
          reviewRequired * 3 +
          repeatViolations * 5
      )
    );

    /*
     * Recent records are already sorted by
     * backend createdAt descending, but sort
     * here as an extra safeguard.
     */
    const recentInspections =
      [...inspections]
        .sort(
          (a, b) =>
            new Date(
              b.createdAt || 0
            ) -
            new Date(
              a.createdAt || 0
            )
        )
        .slice(0, 6)
        .map((inspection) => {
          const items =
            getItems(inspection);

          const item =
            items[0] || {};

          const findings =
            items.reduce(
              (sum, currentItem) =>
                sum +
                getFindings(
                  currentItem
                ).length,
              0
            );

          const score =
            items
              .map(getScore)
              .find(
                (value) =>
                  value !== null
              );

          return {
            id: getInspectionId(
              inspection
            ),

            product:
              getProductName(item),

            manufacturer:
              getManufacturer(item),

            status:
              getDisplayStatus(item),

            score:
              score !== null
                ? `${score}%`
                : "—",

            time:
              formatRelativeTime(
                inspection.createdAt
              ),

            findings,

            source:
              inspection.source ||
              "desktop",
          };
        });

    return {
      totalInspections:
        inspections.length,

      totalViolations,

      complianceRate,

      repeatViolations,

      reviewRequired,

      averageScore,

      riskIndex,

      missingDeclarations,

      unreadableText,

      mrpIssues,

      recentInspections,
    };
  }, [inspections]);

  /* ---------------------------------------------------------------------- */
  /* Render                                                                  */
  /* ---------------------------------------------------------------------- */

  const stats = [
    {
      label: "Total Inspections",
      value:
        dashboardData.totalInspections,
      change: "LIVE",
      icon: ClipboardCheck,
    },
    {
      label: "Violations Detected",
      value:
        dashboardData.totalViolations,
      change:
        dashboardData.totalViolations > 0
          ? "ATTENTION"
          : "CLEAR",
      icon: AlertTriangle,
    },
    {
      label: "Compliance Rate",
      value: `${dashboardData.complianceRate}%`,
      change:
        dashboardData.totalInspections >
        0
          ? "LIVE"
          : "NO DATA",
      icon: CheckCircle2,
    },
    {
      label: "Repeat Violations",
      value:
        dashboardData.repeatViolations,
      change:
        dashboardData.repeatViolations >
        0
          ? "RISK"
          : "CLEAR",
      icon: ShieldAlert,
    },
  ];

  return (
    <div className="space-y-7">
      {/* ------------------------------------------------------------------ */}
      {/* Header                                                              */}
      {/* ------------------------------------------------------------------ */}

      <section className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-indigo-400">
            <Activity size={13} />

            Inspection Command Center
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-white">
            Good afternoon, Inspector.
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-500">
            Monitor product inspections, detect packaging violations and
            prioritize high-risk cases from one workspace.
          </p>

          {error && (
            <div className="mt-3 text-xs text-red-400">
              {error}
            </div>
          )}
        </div>

        <motion.a
          href="/scan"
          whileHover={{
            scale: 1.02,
            y: -2,
          }}
          whileTap={{
            scale: 0.98,
          }}
          className="group flex items-center gap-3 rounded-2xl border border-indigo-400/20 bg-indigo-500/[0.12] px-5 py-3.5 text-sm font-medium text-indigo-200 shadow-[0_0_40px_rgba(99,102,241,0.08)]"
        >
          <ScanLine size={18} />

          Start New Inspection

          <ArrowUpRight
            size={16}
            className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </motion.a>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Stats                                                               */}
      {/* ------------------------------------------------------------------ */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(
          (stat, index) => {
            const Icon =
              stat.icon;

            return (
              <motion.div
                key={stat.label}
                initial={{
                  opacity: 0,
                  y: 12,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{
                  duration: 0.35,
                  delay:
                    index * 0.06,
                }}
                whileHover={{
                  y: -3,
                }}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5"
              >
                <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-indigo-500/[0.06] blur-2xl transition-all group-hover:bg-indigo-500/[0.12]" />

                <div className="relative">
                  <div className="mb-6 flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.035]">
                      <Icon
                        size={17}
                        className="text-zinc-400"
                      />
                    </div>

                    <span
                      className={`text-[10px] font-medium ${
                        stat.change ===
                        "ATTENTION"
                          ? "text-red-400"
                          : stat.change ===
                              "RISK"
                            ? "text-amber-400"
                            : "text-emerald-400"
                      }`}
                    >
                      {stat.change}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-500">
                    {stat.label}
                  </p>

                  <p className="mt-1 text-2xl font-semibold tracking-tight text-white">
                    {loading
                      ? "..."
                      : stat.value}
                  </p>
                </div>
              </motion.div>
            );
          }
        )}
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Main grid                                                           */}
      {/* ------------------------------------------------------------------ */}

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.65fr_1fr]">
        {/* Scan CTA */}
        <motion.div
          initial={{
            opacity: 0,
            scale: 0.985,
          }}
          animate={{
            opacity: 1,
            scale: 1,
          }}
          className="relative min-h-[340px] overflow-hidden rounded-3xl border border-white/[0.07] bg-[#0a0c11]"
        >
          {/* Ambient glow */}
          <div className="absolute left-1/3 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/[0.07] blur-[90px]" />

          {/* Grid */}
          <div
            className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.08) 1px, transparent 1px)",
              backgroundSize:
                "42px 42px",
            }}
          />

          <div className="relative flex h-full flex-col justify-between p-7">
            <div className="flex items-start justify-between">
              <div>
                <div className="mb-3 flex items-center gap-2">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-400 shadow-[0_0_12px_rgba(129,140,248,.9)]" />

                  <span className="text-[10px] uppercase tracking-[0.18em] text-indigo-300">
                    Ready for inspection
                  </span>
                </div>

                <h2 className="text-2xl font-semibold tracking-tight">
                  Scan a packaged commodity.
                </h2>

                <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">
                  Capture the package, let ProScan extract its declarations,
                  then validate them against the compliance engine.
                </p>
              </div>

              <div className="hidden h-12 w-12 items-center justify-center rounded-2xl border border-indigo-400/20 bg-indigo-400/[0.08] sm:flex">
                <ScanLine
                  className="text-indigo-300"
                  size={21}
                />
              </div>
            </div>

            <div className="mt-10">
              <a
                href="/scan"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-zinc-200"
              >
                <ScanLine size={17} />

                Open Inspection Workspace
              </a>

              <div className="mt-5 flex flex-wrap gap-2 text-[10px] text-zinc-600">
                <span className="rounded-full border border-white/[0.06] px-3 py-1.5">
                  AI Vision
                </span>

                <span className="rounded-full border border-white/[0.06] px-3 py-1.5">
                  OCR
                </span>

                <span className="rounded-full border border-white/[0.06] px-3 py-1.5">
                  Rule Engine
                </span>

                <span className="rounded-full border border-white/[0.06] px-3 py-1.5">
                  Evidence
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ---------------------------------------------------------------- */}
        {/* Risk                                                              */}
        {/* ---------------------------------------------------------------- */}

        <div className="rounded-3xl border border-white/[0.07] bg-white/[0.025] p-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-600">
                Network intelligence
              </p>

              <h2 className="mt-2 text-lg font-semibold">
                Risk Overview
              </h2>
            </div>

            <Factory
              size={18}
              className="text-zinc-600"
            />
          </div>

          <div className="flex items-center justify-center py-8">
            <div className="relative flex h-40 w-40 items-center justify-center rounded-full border border-indigo-400/20 bg-indigo-400/[0.025] shadow-[0_0_60px_rgba(99,102,241,0.08)]">
              <div className="absolute inset-3 rounded-full border border-white/[0.05]" />

              <div className="text-center">
                <p className="text-4xl font-semibold">
                  {loading
                    ? "..."
                    : dashboardData.riskIndex}
                </p>

                <p className="mt-1 text-[10px] uppercase tracking-widest text-zinc-600">
                  Risk Index
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <RiskRow
              label="Missing declarations"
              value={
                dashboardData.missingDeclarations
              }
            />

            <RiskRow
              label="Unreadable text"
              value={
                dashboardData.unreadableText
              }
            />

            <RiskRow
              label="MRP inconsistencies"
              value={
                dashboardData.mrpIssues
              }
            />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Recent                                                              */}
      {/* ------------------------------------------------------------------ */}

      <section className="overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.025]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-600">
              Activity stream
            </p>

            <h2 className="mt-1 text-lg font-semibold">
              Recent Inspections
            </h2>
          </div>

          <a
            href="/inspections"
            className="text-xs text-zinc-500 transition hover:text-white"
          >
            View all →
          </a>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="px-6 py-10 text-center text-sm text-zinc-600">
              Loading live inspection records...
            </div>
          ) : dashboardData.recentInspections
              .length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm text-zinc-500">
                No inspection records yet.
              </p>

              <p className="mt-1 text-xs text-zinc-700">
                Complete a scan to populate the activity stream.
              </p>
            </div>
          ) : (
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-white/[0.05] text-[10px] uppercase tracking-wider text-zinc-600">
                  <th className="px-6 py-4 font-medium">
                    Inspection
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Product
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Manufacturer
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Status
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Score
                  </th>

                  <th className="px-6 py-4 font-medium">
                    Time
                  </th>
                </tr>
              </thead>

              <tbody>
                {dashboardData.recentInspections.map(
                  (item) => (
                    <tr
                      key={item.id}
                      className="border-b border-white/[0.04] transition hover:bg-white/[0.025]"
                    >
                      <td className="px-6 py-4 text-xs font-medium text-zinc-300">
                        {item.id}
                      </td>

                      <td className="px-6 py-4 text-xs text-zinc-500">
                        {item.product}
                      </td>

                      <td className="px-6 py-4 text-xs text-zinc-500">
                        {item.manufacturer}
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge
                          status={
                            item.status
                          }
                        />
                      </td>

                      <td className="px-6 py-4 text-xs font-medium text-zinc-300">
                        {item.score}
                      </td>

                      <td className="px-6 py-4 text-xs text-zinc-600">
                        {item.time}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Risk row                                                                   */
/* -------------------------------------------------------------------------- */

function RiskRow({
  label,
  value,
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/[0.05] bg-black/10 px-4 py-3">
      <span className="text-xs text-zinc-500">
        {label}
      </span>

      <span className="text-xs font-medium text-zinc-300">
        {value}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Status badge                                                               */
/* -------------------------------------------------------------------------- */

function StatusBadge({
  status,
}) {
  const styles = {
    Violation:
      "text-red-300 bg-red-400/10 border-red-400/10",

    Compliant:
      "text-emerald-300 bg-emerald-400/10 border-emerald-400/10",

    Review:
      "text-amber-300 bg-amber-400/10 border-amber-400/10",
  };

  return (
    <span
      className={`rounded-full border px-2.5 py-1 text-[10px] ${
        styles[status] ||
        styles.Review
      }`}
    >
      {status}
    </span>
  );
}