import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:5003`;

function formatDate(date) {
  if (!date) return "—";

  try {
    return new Date(date).toLocaleString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    );
  } catch {
    return "—";
  }
}

function getFindings(item) {
  if (Array.isArray(item?.findings)) {
    return item.findings;
  }

  if (
    Array.isArray(
      item?.analysis?.findings
    )
  ) {
    return item.analysis.findings;
  }

  if (
    Array.isArray(
      item?.compliance?.findings
    )
  ) {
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

export default function Analytics() {
  const [inspections, setInspections] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    let mounted = true;

    async function loadAnalytics() {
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

        if (!mounted) return;

        setInspections(
          Array.isArray(data.inspections)
            ? data.inspections
            : []
        );
      } catch (err) {
        console.error(
          "[Analytics] Failed:",
          err
        );

        if (mounted) {
          setError(
            "Unable to load inspection analytics."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadAnalytics();

    return () => {
      mounted = false;
    };
  }, []);

  const analytics = useMemo(() => {
    let totalInspections =
      inspections.length;

    let totalViolations = 0;

    let compliant = 0;

    let reviewRequired = 0;

    let scoreTotal = 0;

    let scoreCount = 0;

    const dailyMap = new Map();

    inspections.forEach(
      (inspection) => {
        const items =
          Array.isArray(
            inspection.items
          )
            ? inspection.items
            : [];

        let inspectionHasViolation =
          false;

        let inspectionCompliant =
          false;

        let inspectionReview =
          false;

        items.forEach((item) => {
          const findings =
            getFindings(item);

          totalViolations +=
            findings.length;

          if (findings.length > 0) {
            inspectionHasViolation =
              true;
          }

          const score =
            getScore(item);

          if (score !== null) {
            scoreTotal += score;
            scoreCount += 1;
          }

          const status =
            getStatus(item);

          if (
            status === "COMPLIANT" ||
            status === "PASS"
          ) {
            inspectionCompliant =
              true;
          }

          if (
            status ===
              "REVIEW_REQUIRED" ||
            status ===
              "NON_COMPLIANT" ||
            status === "VIOLATION"
          ) {
            inspectionReview =
              true;
          }
        });

        if (
          inspectionCompliant &&
          !inspectionHasViolation
        ) {
          compliant += 1;
        }

        if (
          inspectionReview ||
          inspectionHasViolation
        ) {
          reviewRequired += 1;
        }

        const date =
          inspection.createdAt
            ? new Date(
                inspection.createdAt
              )
            : null;

        if (date) {
          const key =
            date.toISOString().slice(0, 10);

          dailyMap.set(
            key,
            (dailyMap.get(key) || 0) + 1
          );
        }
      }
    );

    const complianceRate =
      totalInspections > 0
        ? (
            (compliant /
              totalInspections) *
            100
          ).toFixed(1)
        : "0.0";

    const averageScore =
      scoreCount > 0
        ? (
            scoreTotal / scoreCount
          ).toFixed(1)
        : "0.0";

    const dailyActivity =
      Array.from(
        dailyMap.entries()
      )
        .sort(
          (a, b) =>
            new Date(a[0]) -
            new Date(b[0])
        )
        .slice(-7);

    return {
      totalInspections,
      totalViolations,
      compliant,
      reviewRequired,
      complianceRate,
      averageScore,
      dailyActivity,
    };
  }, [inspections]);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Analytics
        </h1>

        <p className="text-sm opacity-60 mt-1">
          Real inspection intelligence from
          MongoDB records
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-8 text-center opacity-60">
          Loading inspection analytics...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <MetricCard
              title="Total Inspections"
              value={
                analytics.totalInspections
              }
              subtitle="MongoDB records"
            />

            <MetricCard
              title="Violations"
              value={
                analytics.totalViolations
              }
              subtitle="Rule engine findings"
            />

            <MetricCard
              title="Compliance Rate"
              value={`${analytics.complianceRate}%`}
              subtitle="Verified compliant inspections"
            />

            <MetricCard
              title="Review Required"
              value={
                analytics.reviewRequired
              }
              subtitle="Needs inspector attention"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-semibold">
                    Inspection Activity
                  </h2>

                  <p className="text-xs opacity-50 mt-1">
                    Last 7 active days
                  </p>
                </div>
              </div>

              {analytics.dailyActivity.length ===
              0 ? (
                <div className="py-12 text-center opacity-50">
                  No inspection records yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {analytics.dailyActivity.map(
                    ([date, count]) => (
                      <div
                        key={date}
                        className="flex items-center gap-4"
                      >
                        <div className="w-24 text-xs opacity-60">
                          {new Date(
                            date
                          ).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                            }
                          )}
                        </div>

                        <div className="flex-1 h-3 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-cyan-400"
                            style={{
                              width: `${Math.min(
                                count * 20,
                                100
                              )}%`,
                            }}
                          />
                        </div>

                        <div className="w-8 text-right text-sm">
                          {count}
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <h2 className="font-semibold">
                Inspection Health
              </h2>

              <p className="text-xs opacity-50 mt-1 mb-6">
                Calculated from actual inspection
                results
              </p>

              <div className="space-y-5">
                <HealthRow
                  label="Average AI/Rule Score"
                  value={`${analytics.averageScore}%`}
                />

                <HealthRow
                  label="Compliant"
                  value={
                    analytics.compliant
                  }
                />

                <HealthRow
                  label="Review Required"
                  value={
                    analytics.reviewRequired
                  }
                />

                <HealthRow
                  label="Violations"
                  value={
                    analytics.totalViolations
                  }
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
            <div className="p-5 border-b border-white/10">
              <h2 className="font-semibold">
                Recent Inspection Activity
              </h2>

              <p className="text-xs opacity-50 mt-1">
                Latest records stored in MongoDB
              </p>
            </div>

            {inspections.length === 0 ? (
              <div className="p-10 text-center opacity-50">
                No inspection records available.
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {inspections
                  .slice(0, 10)
                  .map((inspection) => {
                    const items =
                      Array.isArray(
                        inspection.items
                      )
                        ? inspection.items
                        : [];

                    const findingCount =
                      items.reduce(
                        (sum, item) =>
                          sum +
                          getFindings(item)
                            .length,
                        0
                      );

                    return (
                      <div
                        key={
                          inspection.id ||
                          inspection._id
                        }
                        className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                      >
                        <div>
                          <div className="font-medium">
                            {inspection.id ||
                              inspection._id}
                          </div>

                          <div className="text-xs opacity-50 mt-1">
                            {formatDate(
                              inspection.createdAt
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-sm">
                          <span className="opacity-60">
                            {inspection.source ||
                              "desktop"}
                          </span>

                          <span>
                            {inspection.imageCount ||
                              0}{" "}
                            images
                          </span>

                          <span
                            className={
                              findingCount > 0
                                ? "text-red-300"
                                : "text-emerald-300"
                            }
                          >
                            {findingCount} findings
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function MetricCard({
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

function HealthRow({
  label,
  value,
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm opacity-60">
        {label}
      </span>

      <span className="font-semibold">
        {value}
      </span>
    </div>
  );
}