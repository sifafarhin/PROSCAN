import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  getInspections,
  getInspectionById,
} from "../api/inspectionApi";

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

function getInspectionId(inspection) {
  return (
    inspection?.id ||
    inspection?.inspectionId ||
    inspection?._id ||
    "UNKNOWN"
  );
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
    item?.complianceScore ??
    item?.analysis?.complianceScore;

  if (
    typeof score === "number" &&
    Number.isFinite(score)
  ) {
    return score;
  }

  return null;
}

function getStatus(item) {
  return String(
    item?.compliance?.status ||
      item?.status ||
      item?.analysis?.status ||
      "UNKNOWN"
  ).toUpperCase();
}

function getProductName(item) {
  return (
    item?.productName ||
    item?.product ||
    item?.name ||
    item?.declarations?.commonGenericName ||
    item?.declarations?.productName ||
    item?.analysis?.declarations
      ?.commonGenericName ||
    item?.analysis?.declarations
      ?.productName ||
    item?.analysis?.productName ||
    "Packaged Commodity"
  );
}

function getManufacturer(item) {
  return (
    item?.declarations?.manufacturer ||
    item?.manufacturer ||
    item?.analysis?.declarations
      ?.manufacturer ||
    item?.analysis?.manufacturer ||
    "Unknown Manufacturer"
  );
}

function getImporter(item) {
  return (
    item?.declarations?.importer ||
    item?.importer ||
    item?.analysis?.declarations?.importer ||
    "—"
  );
}

function getCountryOfOrigin(item) {
  return (
    item?.declarations?.countryOfOrigin ||
    item?.declarations?.country ||
    item?.countryOfOrigin ||
    item?.country ||
    item?.analysis?.declarations
      ?.countryOfOrigin ||
    item?.analysis?.declarations?.country ||
    "—"
  );
}

function getBatchNumber(item) {
  return (
    item?.declarations?.batchNumber ||
    item?.declarations?.batchNo ||
    item?.batchNumber ||
    item?.batchNo ||
    item?.analysis?.declarations
      ?.batchNumber ||
    item?.analysis?.declarations?.batchNo ||
    "—"
  );
}

function getNetQuantity(item) {
  return (
    item?.declarations?.netQuantity ||
    item?.netQuantity ||
    item?.analysis?.declarations
      ?.netQuantity ||
    "—"
  );
}

function getMRP(item) {
  return (
    item?.declarations?.mrp ||
    item?.declarations?.MRP ||
    item?.mrp ||
    item?.MRP ||
    item?.analysis?.declarations?.mrp ||
    item?.analysis?.declarations?.MRP ||
    "—"
  );
}

function getUnitSalePrice(item) {
  return (
    item?.declarations?.unitSalePrice ||
    item?.unitSalePrice ||
    item?.analysis?.declarations
      ?.unitSalePrice ||
    "—"
  );
}

function getManufacturingDate(item) {
  return (
    item?.declarations?.manufacturingDate ||
    item?.declarations?.manufactureDate ||
    item?.manufacturingDate ||
    item?.manufactureDate ||
    item?.analysis?.declarations
      ?.manufacturingDate ||
    item?.analysis?.declarations
      ?.manufactureDate ||
    "—"
  );
}

function getExpiryDate(item) {
  return (
    item?.declarations?.expiryDate ||
    item?.declarations?.useBy ||
    item?.declarations?.bestBefore ||
    item?.expiryDate ||
    item?.useBy ||
    item?.bestBefore ||
    item?.analysis?.declarations
      ?.expiryDate ||
    item?.analysis?.declarations?.useBy ||
    item?.analysis?.declarations?.bestBefore ||
    "—"
  );
}

function getConsumerCare(item) {
  return (
    item?.declarations?.consumerCare ||
    item?.declarations?.consumerCareDetails ||
    item?.consumerCare ||
    item?.analysis?.declarations
      ?.consumerCare ||
    "—"
  );
}

function getCategory(item) {
  return (
    item?.declarations?.category ||
    item?.category ||
    item?.analysis?.category ||
    "—"
  );
}

function getEvidence(item) {
  if (item?.evidence) {
    return item.evidence;
  }

  if (item?.analysis?.evidence) {
    return item.analysis.evidence;
  }

  if (item?.compliance?.evidence) {
    return item.compliance.evidence;
  }

  return null;
}

function getRuleEngine(item) {
  return (
    item?.ruleEngine ||
    item?.compliance?.ruleEngine ||
    item?.analysis?.ruleEngine ||
    item?.compliance?.engine ||
    "LM-PCR"
  );
}

function getRuleVersion(item) {
  return (
    item?.compliance?.ruleVersion ||
    item?.ruleVersion ||
    item?.analysis?.ruleVersion ||
    item?.compliance?.version ||
    "—"
  );
}

function getExtractedText(item) {
  return (
    item?.analysis?.text ||
    item?.analysis?.extractedText ||
    item?.extractedText ||
    item?.ocrText ||
    item?.text ||
    ""
  );
}

function getDeclarations(item) {
  return (
    item?.declarations ||
    item?.analysis?.declarations ||
    {}
  );
}

function stringifyValue(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "—";
  }

  if (typeof value === "boolean") {
    return value ? "YES" : "NO";
  }

  if (
    typeof value === "object"
  ) {
    try {
      return JSON.stringify(
        value,
        null,
        2
      );
    } catch {
      return "—";
    }
  }

  return String(value);
}

export default function Reports() {
  const [inspections, setInspections] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [detailLoading, setDetailLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [detailError, setDetailError] =
    useState("");

  const [selectedId, setSelectedId] =
    useState(null);

  const [selectedInspection, setSelectedInspection] =
    useState(null);

  useEffect(() => {
    let mounted = true;

    async function loadReports() {
      try {
        setLoading(true);
        setError("");

        const data =
          await getInspections();

        if (!mounted) return;

        const records =
          Array.isArray(data?.inspections)
            ? data.inspections
            : [];

        setInspections(records);

        if (
          records.length > 0 &&
          !selectedId
        ) {
          const firstId =
            getInspectionId(records[0]);

          setSelectedId(firstId);
        }
      } catch (err) {
        console.error(
          "[Reports] Failed to load:",
          err
        );

        if (mounted) {
          setError(
            "Unable to load inspection reports."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadReports();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadSelectedInspection() {
      if (!selectedId) {
        setSelectedInspection(null);
        return;
      }

      try {
        setDetailLoading(true);
        setDetailError("");

        /*
         * Load the complete inspection directly
         * from MongoDB using the existing API.
         */
        const data =
          await getInspectionById(
            selectedId
          );

        if (!mounted) return;

        if (data?.inspection) {
          setSelectedInspection(
            data.inspection
          );
        } else {
          /*
           * Fallback to the record already
           * loaded in the list.
           */
          const fallback =
            inspections.find(
              (inspection) =>
                getInspectionId(
                  inspection
                ) === selectedId
            );

          setSelectedInspection(
            fallback || null
          );
        }
      } catch (err) {
        console.error(
          "[Reports] Failed to load detail:",
          err
        );

        if (!mounted) return;

        const fallback =
          inspections.find(
            (inspection) =>
              getInspectionId(
                inspection
              ) === selectedId
          );

        if (fallback) {
          setSelectedInspection(
            fallback
          );
        } else {
          setSelectedInspection(null);
        }

        setDetailError(
          "Unable to load complete inspection details."
        );
      } finally {
        if (mounted) {
          setDetailLoading(false);
        }
      }
    }

    loadSelectedInspection();

    return () => {
      mounted = false;
    };
  }, [selectedId, inspections]);

  const selectedFromList =
    useMemo(
      () =>
        inspections.find(
          (inspection) =>
            getInspectionId(
              inspection
            ) === selectedId
        ) || null,
      [inspections, selectedId]
    );

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Reports
        </h1>

        <p className="text-sm opacity-60 mt-1">
          Inspection reports generated from
          persistent MongoDB records
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center opacity-60">
          Loading reports...
        </div>
      ) : inspections.length ===
        0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center">
          <div className="text-lg font-semibold">
            No reports available
          </div>

          <div className="text-sm opacity-50 mt-2">
            Complete an inspection first.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-6">
          {/* LEFT: INSPECTION HISTORY */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
            <div className="p-5 border-b border-white/10">
              <h2 className="font-semibold">
                Inspection Records
              </h2>

              <p className="text-xs opacity-50 mt-1">
                {inspections.length} stored reports
              </p>
            </div>

            <div className="max-h-[650px] overflow-y-auto">
              {inspections.map(
                (inspection) => {
                  const id =
                    getInspectionId(
                      inspection
                    );

                  const items =
                    Array.isArray(
                      inspection.items
                    )
                      ? inspection.items
                      : [];

                  const findings =
                    items.reduce(
                      (sum, item) =>
                        sum +
                        getFindings(item)
                          .length,
                      0
                    );

                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() =>
                        setSelectedId(id)
                      }
                      className={`w-full text-left p-4 border-b border-white/10 transition ${
                        selectedId === id
                          ? "bg-white/10"
                          : "hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-medium text-sm">
                            {id}
                          </div>

                          <div className="text-xs opacity-40 mt-1">
                            {formatDate(
                              inspection.createdAt
                            )}
                          </div>
                        </div>

                        <span
                          className={`text-xs ${
                            findings > 0
                              ? "text-red-300"
                              : "text-emerald-300"
                          }`}
                        >
                          {findings} findings
                        </span>
                      </div>

                      <div className="flex items-center gap-3 mt-3 text-xs opacity-50">
                        <span>
                          {inspection.source ||
                            "desktop"}
                        </span>

                        <span>
                          {inspection.imageCount ||
                            0}{" "}
                          images
                        </span>
                      </div>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* RIGHT: FULL REPORT */}
          <div className="space-y-6">
            {detailLoading ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center opacity-60">
                Loading complete inspection record...
              </div>
            ) : detailError ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4 text-yellow-200">
                  {detailError}
                </div>

                {selectedFromList && (
                  <ReportDetail
                    inspection={
                      selectedFromList
                    }
                  />
                )}
              </div>
            ) : !selectedInspection ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center opacity-50">
                Select an inspection.
              </div>
            ) : (
              <ReportDetail
                inspection={
                  selectedInspection
                }
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ReportDetail({
  inspection,
}) {
  const items =
    Array.isArray(
      inspection?.items
    )
      ? inspection.items
      : [];

  const totalFindings =
    items.reduce(
      (sum, item) =>
        sum +
        getFindings(item).length,
      0
    );

  const scores = items
    .map(getScore)
    .filter(
      (score) => score !== null
    );

  const averageScore =
    scores.length > 0
      ? (
          scores.reduce(
            (sum, score) =>
              sum + score,
            0
          ) / scores.length
        ).toFixed(1)
      : "—";

  return (
    <>
      {/* REPORT HEADER */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5">
          <div>
            <div className="text-xs uppercase tracking-wider opacity-40">
              Inspection Report
            </div>

            <h2 className="text-xl font-bold mt-2">
              {getInspectionId(
                inspection
              )}
            </h2>

            <div className="text-sm opacity-50 mt-2">
              {formatDate(
                inspection?.createdAt
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <ReportStat
              label="Items"
              value={items.length}
            />

            <ReportStat
              label="Findings"
              value={totalFindings}
            />

            <ReportStat
              label="Avg. Score"
              value={
                averageScore === "—"
                  ? "—"
                  : `${averageScore}%`
              }
            />
          </div>
        </div>

        {/* INSPECTION METADATA */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
          <InfoBox
            label="Source"
            value={
              inspection?.source ||
              "desktop"
            }
          />

          <InfoBox
            label="Images"
            value={
              inspection?.imageCount ??
              0
            }
          />

          <InfoBox
            label="Session"
            value={
              inspection?.sessionId ||
              "—"
            }
          />

          <InfoBox
            label="Record ID"
            value={
              inspection?._id ||
              inspection?.id ||
              "—"
            }
          />
        </div>
      </div>

      {/* COMPLETE ITEMS */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
        <div className="p-5 border-b border-white/10">
          <h3 className="font-semibold">
            Inspection Findings
          </h3>

          <p className="text-xs opacity-50 mt-1">
            Complete product, declaration,
            compliance, evidence and
            rule-engine record
          </p>
        </div>

        <div className="divide-y divide-white/10">
          {items.length === 0 ? (
            <div className="p-8 text-center opacity-50">
              No item-level records.
            </div>
          ) : (
            items.map(
              (item, index) => (
                <InspectionItem
                  key={index}
                  item={item}
                  index={index}
                />
              )
            )
          )}
        </div>
      </div>
    </>
  );
}

function InspectionItem({
  item,
  index,
}) {
  const findings =
    getFindings(item);

  const score =
    getScore(item);

  const status =
    getStatus(item);

  const productName =
    getProductName(item);

  const manufacturer =
    getManufacturer(item);

  const importer =
    getImporter(item);

  const country =
    getCountryOfOrigin(item);

  const batch =
    getBatchNumber(item);

  const netQuantity =
    getNetQuantity(item);

  const mrp =
    getMRP(item);

  const unitSalePrice =
    getUnitSalePrice(item);

  const manufacturingDate =
    getManufacturingDate(item);

  const expiryDate =
    getExpiryDate(item);

  const consumerCare =
    getConsumerCare(item);

  const category =
    getCategory(item);

  const evidence =
    getEvidence(item);

  const ruleEngine =
    getRuleEngine(item);

  const ruleVersion =
    getRuleVersion(item);

  const declarations =
    getDeclarations(item);

  const extractedText =
    getExtractedText(item);

  const analysis =
    item?.analysis || {};

  const compliance =
    item?.compliance || {};

  const statusIsCompliant =
    status === "COMPLIANT" ||
    status === "PASS";

  return (
    <div className="p-5 space-y-6">
      {/* ITEM HEADER */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <div className="text-xs opacity-40">
            ITEM {index + 1}
          </div>

          <h4 className="font-semibold mt-1">
            {productName}
          </h4>

          <div className="text-sm opacity-50 mt-1">
            {manufacturer}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`text-xs rounded-full border px-3 py-1 ${
              statusIsCompliant
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : status ===
                    "NON_COMPLIANT" ||
                  status ===
                    "VIOLATION"
                ? "border-red-500/30 bg-red-500/10 text-red-300"
                : "border-yellow-500/30 bg-yellow-500/10 text-yellow-300"
            }`}
          >
            {status}
          </span>

          {score !== null && (
            <span className="text-sm font-semibold">
              {score}%
            </span>
          )}
        </div>
      </div>

      {/* PRODUCT INFORMATION */}
      <ReportSection
        title="Product Information"
        subtitle="Identity and source information extracted from the inspection"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <InfoBox
            label="Product"
            value={productName}
          />

          <InfoBox
            label="Category"
            value={category}
          />

          <InfoBox
            label="Manufacturer"
            value={manufacturer}
          />

          <InfoBox
            label="Importer"
            value={importer}
          />

          <InfoBox
            label="Country of Origin"
            value={country}
          />

          <InfoBox
            label="Batch / Lot"
            value={batch}
          />
        </div>
      </ReportSection>

      {/* PACKAGE DECLARATIONS */}
      <ReportSection
        title="Package Declarations"
        subtitle="Declarations detected or stored for this inspection"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <InfoBox
            label="Net Quantity"
            value={netQuantity}
          />

          <InfoBox
            label="MRP"
            value={mrp}
          />

          <InfoBox
            label="Unit Sale Price"
            value={unitSalePrice}
          />

          <InfoBox
            label="Manufacturing Date"
            value={manufacturingDate}
          />

          <InfoBox
            label="Best Before / Use By"
            value={expiryDate}
          />

          <InfoBox
            label="Consumer Care"
            value={consumerCare}
          />
        </div>

        {Object.keys(declarations).length >
          0 && (
          <div className="mt-4">
            <div className="text-xs uppercase tracking-wider opacity-40 mb-2">
              Stored Declaration Object
            </div>

            <pre className="rounded-xl border border-white/10 bg-black/20 p-4 text-xs opacity-70 overflow-x-auto whitespace-pre-wrap">
              {JSON.stringify(
                declarations,
                null,
                2
              )}
            </pre>
          </div>
        )}
      </ReportSection>

      {/* AI / OCR */}
      <ReportSection
        title="AI / READ Results"
        subtitle="Information extracted from the inspected package"
      >
        {extractedText ? (
          <div>
            <div className="text-xs uppercase tracking-wider opacity-40 mb-2">
              Extracted Text
            </div>

            <div className="rounded-xl border border-white/10 bg-black/20 p-4 text-sm whitespace-pre-wrap">
              {extractedText}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm opacity-50">
            No extracted OCR text stored for this record.
          </div>
        )}

        {Object.keys(analysis).length >
          0 && (
          <div className="mt-4">
            <div className="text-xs uppercase tracking-wider opacity-40 mb-2">
              Analysis Record
            </div>

            <pre className="rounded-xl border border-white/10 bg-black/20 p-4 text-xs opacity-70 overflow-x-auto whitespace-pre-wrap">
              {JSON.stringify(
                analysis,
                null,
                2
              )}
            </pre>
          </div>
        )}
      </ReportSection>

      {/* COMPLIANCE */}
      <ReportSection
        title="Compliance / CHECK"
        subtitle="Deterministic compliance result associated with this inspection"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <InfoBox
            label="Status"
            value={status}
          />

          <InfoBox
            label="Score"
            value={
              score !== null
                ? `${score}%`
                : "—"
            }
          />

          <InfoBox
            label="Rule Engine"
            value={ruleEngine}
          />

          <InfoBox
            label="Rule Version"
            value={ruleVersion}
          />
        </div>

        {Object.keys(compliance).length >
          0 && (
          <div className="mt-4">
            <div className="text-xs uppercase tracking-wider opacity-40 mb-2">
              Compliance Record
            </div>

            <pre className="rounded-xl border border-white/10 bg-black/20 p-4 text-xs opacity-70 overflow-x-auto whitespace-pre-wrap">
              {JSON.stringify(
                compliance,
                null,
                2
              )}
            </pre>
          </div>
        )}
      </ReportSection>

      {/* FINDINGS */}
      <ReportSection
        title="Rule Engine Findings"
        subtitle="Violations, severity and rule references identified during evaluation"
      >
        {findings.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/5 p-5 text-sm opacity-50">
            No findings stored for this inspection item.
          </div>
        ) : (
          <div className="space-y-3">
            {findings.map(
              (
                finding,
                findingIndex
              ) => (
                <FindingCard
                  key={
                    findingIndex
                  }
                  finding={
                    finding
                  }
                  index={
                    findingIndex
                  }
                />
              )
            )}
          </div>
        )}
      </ReportSection>

      {/* EVIDENCE */}
      <ReportSection
        title="Evidence / PROVE"
        subtitle="Evidence associated with the inspection record"
      >
        {evidence ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
              <div className="text-xs uppercase tracking-wider text-emerald-300/70">
                Evidence Status
              </div>

              <div className="text-sm font-medium text-emerald-200 mt-2">
                AVAILABLE
              </div>
            </div>

            <pre className="rounded-xl border border-white/10 bg-black/20 p-4 text-xs opacity-70 overflow-x-auto whitespace-pre-wrap">
              {stringifyValue(
                evidence
              )}
            </pre>
          </div>
        ) : (
          <div className="rounded-xl border border-white/10 bg-white/5 p-5 text-sm opacity-50">
            No evidence object is stored in this inspection record.
          </div>
        )}
      </ReportSection>

      {/* RAW ITEM RECORD */}
      <ReportSection
        title="Inspection Record"
        subtitle="Complete stored item payload from MongoDB"
      >
        <pre className="rounded-xl border border-white/10 bg-black/20 p-4 text-xs opacity-70 overflow-x-auto whitespace-pre-wrap max-h-[500px] overflow-y-auto">
          {JSON.stringify(
            item,
            null,
            2
          )}
        </pre>
      </ReportSection>
    </div>
  );
}

function FindingCard({
  finding,
  index,
}) {
  if (
    typeof finding ===
    "string"
  ) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
        <div className="text-xs uppercase tracking-wider text-red-300/60">
          Finding {index + 1}
        </div>

        <div className="font-medium text-red-200 mt-2">
          {finding}
        </div>
      </div>
    );
  }

  const title =
    finding?.title ||
    finding?.message ||
    finding?.description ||
    finding?.finding ||
    finding?.issue ||
    "Compliance finding";

  const rule =
    finding?.rule ||
    finding?.ruleReference ||
    finding?.ruleId ||
    finding?.ruleCode ||
    "—";

  const severity =
    finding?.severity ||
    finding?.level ||
    "—";

  const reason =
    finding?.reason ||
    finding?.explanation ||
    finding?.details ||
    finding?.message ||
    "—";

  const evidence =
    finding?.evidence ||
    finding?.evidenceReference ||
    finding?.evidenceText ||
    "—";

  return (
    <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-wider text-red-300/60">
            Finding {index + 1}
          </div>

          <div className="font-medium text-red-200 mt-2">
            {title}
          </div>
        </div>

        <span className="text-xs rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-red-300">
          {String(
            severity
          ).toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
        <InfoBox
          label="Rule"
          value={rule}
        />

        <InfoBox
          label="Severity"
          value={severity}
        />
      </div>

      <div className="mt-4">
        <div className="text-xs uppercase tracking-wider opacity-40">
          Reason
        </div>

        <div className="text-sm mt-2 opacity-80 whitespace-pre-wrap">
          {reason}
        </div>
      </div>

      <div className="mt-4">
        <div className="text-xs uppercase tracking-wider opacity-40">
          Evidence
        </div>

        <div className="text-sm mt-2 opacity-80 whitespace-pre-wrap">
          {stringifyValue(
            evidence
          )}
        </div>
      </div>

      <div className="mt-4">
        <details>
          <summary className="cursor-pointer text-xs opacity-50 hover:opacity-80">
            View complete finding record
          </summary>

          <pre className="mt-3 rounded-xl border border-white/10 bg-black/20 p-4 text-xs opacity-70 overflow-x-auto whitespace-pre-wrap">
            {JSON.stringify(
              finding,
              null,
              2
            )}
          </pre>
        </details>
      </div>
    </div>
  );
}

function ReportSection({
  title,
  subtitle,
  children,
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="mb-4">
        <h4 className="font-semibold">
          {title}
        </h4>

        {subtitle && (
          <p className="text-xs opacity-50 mt-1">
            {subtitle}
          </p>
        )}
      </div>

      {children}
    </div>
  );
}

function ReportStat({
  label,
  value,
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center">
      <div className="text-lg font-bold">
        {value}
      </div>

      <div className="text-[10px] uppercase tracking-wider opacity-40">
        {label}
      </div>
    </div>
  );
}

function InfoBox({
  label,
  value,
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="text-[10px] uppercase tracking-wider opacity-40">
        {label}
      </div>

      <div className="text-sm font-medium mt-2 break-words whitespace-pre-wrap">
        {stringifyValue(
          value
        )}
      </div>
    </div>
  );
}