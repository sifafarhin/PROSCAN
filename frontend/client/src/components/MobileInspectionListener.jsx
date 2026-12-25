import {
  useEffect,
  useState,
} from "react";

import {
  X,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:5003`;

export default function MobileInspectionListener() {
  const [inspection, setInspection] =
    useState(null);

  const [visible, setVisible] =
    useState(false);

  useEffect(() => {
    const eventsUrl =
      `${API_URL}/api/mobile/events`;

    console.log(
      "[ProScan] Connecting to mobile inspection channel:",
      eventsUrl
    );

    const eventSource =
      new EventSource(eventsUrl);

    eventSource.onopen = () => {
      console.log(
        "[ProScan] Mobile inspection channel connected."
      );
    };
eventSource.onmessage = (event) => {
  try {
    const data = JSON.parse(event.data);

    console.log(
      "[ProScan] SSE event received:",
      data
    );

    // Ignore initial connection message
    if (data?.type === "CONNECTED") {
      return;
    }

    // Support both:
    // { inspection: {...} }
    // and
    // { ...inspection }
    const incomingInspection =
      data?.inspection || data;

    if (!incomingInspection?.items?.length) {
      console.warn(
        "[ProScan] SSE event has no inspection result:",
        data
      );
      return;
    }

    // Only show MOBILE inspection results
    if (
      incomingInspection?.source &&
      incomingInspection.source !== "mobile"
    ) {
      return;
    }

    console.log(
      "[ProScan] Mobile inspection received:",
      incomingInspection
    );

    setInspection(incomingInspection);
    setVisible(true);
  } catch (error) {
    console.error(
      "[ProScan] Invalid mobile event:",
      error,
      event.data
    );
  }
};

    eventSource.onerror = () => {
      console.warn(
        "[ProScan] Mobile inspection channel disconnected. Browser will retry."
      );
    };

    return () => {
      eventSource.close();
    };
  }, []);

  if (
    !visible ||
    !inspection
  ) {
    return null;
  }

  const product =
    inspection.items?.[0];

  const analysis =
    product?.analysis;

  const compliance =
    product?.compliance;

  const score =
    compliance?.complianceScore ?? 0;

  const status =
    compliance?.overallStatus ||
    "REVIEW_REQUIRED";

  const statusIsGood =
    status === "COMPLIANT";

  return (
    <div className="fixed bottom-5 right-5 z-[100] w-[430px] max-w-[calc(100vw-40px)] overflow-hidden rounded-2xl border border-cyan-400/20 bg-zinc-950 shadow-2xl shadow-black/50">

      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-zinc-800 bg-cyan-400/5 px-5 py-4">

        <div className="flex items-center gap-3">

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/10">
            <Smartphone
              size={19}
              className="text-cyan-400"
            />
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-cyan-400">
              Mobile Inspection
            </p>

            <p className="mt-0.5 text-sm font-semibold text-white">
              New result received
            </p>
          </div>

        </div>

        <button
          type="button"
          onClick={() =>
            setVisible(false)
          }
          className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-white"
        >
          <X size={17} />
        </button>

      </div>

      {/* RESULT */}
      <div className="space-y-4 p-5">

        <div className="flex items-start justify-between gap-4">

          <div>
            <p className="text-xs text-zinc-500">
              PRODUCT DETECTED
            </p>

            <h3 className="mt-1 text-lg font-semibold text-white">
              {analysis?.productName ||
                "Unknown Product"}
            </h3>

            {analysis?.brand && (
              <p className="mt-1 text-xs text-zinc-500">
                {analysis.brand}
              </p>
            )}
          </div>

          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
              statusIsGood
                ? "bg-emerald-500/10"
                : "bg-amber-500/10"
            }`}
          >
            {statusIsGood ? (
              <CheckCircle2
                size={23}
                className="text-emerald-400"
              />
            ) : (
              <AlertTriangle
                size={23}
                className="text-amber-400"
              />
            )}
          </div>

        </div>

        {/* SCORE */}
        <div className="grid grid-cols-2 gap-3">

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">
              Compliance
            </p>

            <p className="mt-1 text-sm font-semibold">
              {status}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">
              Score
            </p>

            <p className="mt-1 text-sm font-semibold text-cyan-400">
              {score}%
            </p>
          </div>

        </div>

        {/* DETAILS */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">

          <p className="text-[10px] uppercase tracking-wider text-zinc-500">
            Extracted Information
          </p>

          <div className="mt-3 space-y-2 text-xs">

            <div className="flex justify-between gap-4">
              <span className="text-zinc-500">
                Net Quantity
              </span>

              <span>
                {analysis?.netQuantity ||
                  "—"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-zinc-500">
                MRP
              </span>

              <span>
                {analysis?.mrp ||
                  "—"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-zinc-500">
                Country
              </span>

              <span>
                {analysis?.countryOfOrigin ||
                  "—"}
              </span>
            </div>

          </div>

        </div>

        {/* EVIDENCE */}
        <div className="flex items-center justify-between text-xs">

          <span className="text-zinc-500">
            Evidence
          </span>

          <span className="text-cyan-400">
            {analysis?.evidence
              ?.evidenceQuality ||
              "AVAILABLE"}
          </span>

        </div>

        <div className="flex items-center justify-between text-xs">

          <span className="text-zinc-500">
            Rule Engine
          </span>

          <span className="text-zinc-300">
            {compliance?.engineVersion ||
              "LM-PCR"}
          </span>

        </div>

        <div className="flex items-center justify-between gap-3 pt-1">

          <button
            type="button"
            onClick={() =>
              setVisible(false)
            }
            className="flex-1 rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-medium text-zinc-300 hover:bg-zinc-900"
          >
            DISMISS
          </button>

          <button
            type="button"
            onClick={() => {
  try {
    sessionStorage.setItem(
      "proscan_mobile_inspection",
      JSON.stringify(inspection)
    );
  } catch (error) {
    console.error(
      "[ProScan] Could not store mobile inspection:",
      error
    );
  }

  setVisible(false);

  window.location.href = "/scan";
}}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-zinc-950"
          >
            OPEN INSPECTION
            <ExternalLink size={14} />
          </button>

        </div>

      </div>

    </div>
  );
}