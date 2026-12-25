import React, {
  useEffect,
  useState,
} from "react";

const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:5003`;

function formatDate(date) {
  if (!date) return "—";

  try {
    return new Date(date).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  } catch {
    return "—";
  }
}

function RiskBadge({ risk }) {
  const normalized =
    String(risk || "LOW").toUpperCase();

  const classes = {
    HIGH:
      "border-red-500/30 bg-red-500/10 text-red-300",
    MEDIUM:
      "border-yellow-500/30 bg-yellow-500/10 text-yellow-300",
    LOW:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${
        classes[normalized] ||
        classes.LOW
      }`}
    >
      {normalized}
    </span>
  );
}

export default function Manufacturers() {
  const [manufacturers, setManufacturers] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    let mounted = true;

    async function loadManufacturers() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/inspections/manufacturers`
        );

        if (!response.ok) {
          throw new Error(
            `Server returned ${response.status}`
          );
        }

        const data =
          await response.json();

        if (!mounted) return;

        setManufacturers(
          Array.isArray(
            data.manufacturers
          )
            ? data.manufacturers
            : []
        );
      } catch (err) {
        console.error(
          "[Manufacturers] Failed:",
          err
        );

        if (mounted) {
          setError(
            "Unable to load manufacturer intelligence."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadManufacturers();

    return () => {
      mounted = false;
    };
  }, []);

  const highRisk =
    manufacturers.filter(
      (item) => item.risk === "HIGH"
    ).length;

  const mediumRisk =
    manufacturers.filter(
      (item) => item.risk === "MEDIUM"
    ).length;

  const totalViolations =
    manufacturers.reduce(
      (sum, item) =>
        sum +
        Number(item.violations || 0),
      0
    );

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Manufacturers
        </h1>

        <p className="text-sm opacity-60 mt-1">
          Manufacturer risk intelligence from
          real inspection records
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SummaryCard
          title="Manufacturers"
          value={manufacturers.length}
          subtitle="Detected from inspections"
        />

        <SummaryCard
          title="High Risk"
          value={highRisk}
          subtitle="Requires priority attention"
        />

        <SummaryCard
          title="Total Findings"
          value={totalViolations}
          subtitle="Across manufacturer records"
        />
      </div>

      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center opacity-60">
          Loading manufacturer intelligence...
        </div>
      ) : manufacturers.length ===
        0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center">
          <div className="text-lg font-semibold">
            No manufacturer records yet
          </div>

          <div className="text-sm opacity-50 mt-2">
            Complete an inspection to populate
            this intelligence view.
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
          <div className="p-5 border-b border-white/10 flex items-center justify-between">
            <div>
              <h2 className="font-semibold">
                Manufacturer Risk Intelligence
              </h2>

              <p className="text-xs opacity-50 mt-1">
                Calculated from actual inspection
                findings
              </p>
            </div>

            <div className="text-xs opacity-50">
              {mediumRisk} medium risk
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider opacity-40 border-b border-white/10">
                  <th className="px-5 py-4">
                    Manufacturer
                  </th>

                  <th className="px-5 py-4">
                    Inspections
                  </th>

                  <th className="px-5 py-4">
                    Findings
                  </th>

                  <th className="px-5 py-4">
                    Compliance
                  </th>

                  <th className="px-5 py-4">
                    Risk
                  </th>

                  <th className="px-5 py-4">
                    Last Inspection
                  </th>
                </tr>
              </thead>

              <tbody>
                {manufacturers.map(
                  (manufacturer) => (
                    <tr
                      key={
                        manufacturer.manufacturer
                      }
                      className="border-b border-white/10 last:border-b-0 hover:bg-white/[0.03]"
                    >
                      <td className="px-5 py-4">
                        <div className="font-medium">
                          {
                            manufacturer.manufacturer
                          }
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm">
                        {
                          manufacturer.inspections
                        }
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={
                            manufacturer.violations >
                            0
                              ? "text-red-300"
                              : "text-emerald-300"
                          }
                        >
                          {
                            manufacturer.violations
                          }
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {manufacturer.complianceRate !==
                        null
                          ? `${manufacturer.complianceRate}%`
                          : "—"}
                      </td>

                      <td className="px-5 py-4">
                        <RiskBadge
                          risk={
                            manufacturer.risk
                          }
                        />
                      </td>

                      <td className="px-5 py-4 text-sm opacity-60">
                        {formatDate(
                          manufacturer.lastInspection
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  subtitle,
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="text-xs uppercase tracking-wider opacity-50">
        {title}
      </div>

      <div className="text-3xl font-bold mt-3">
        {value}
      </div>

      <div className="text-xs opacity-40 mt-2">
        {subtitle}
      </div>
    </div>
  );
}