import { useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:5003`;

export default function MobileScan() {
  const inputRef = useRef(null);

  const [images, setImages] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [scanStage, setScanStage] = useState("");

  function openCamera() {
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
      inputRef.current.click();
    }
  }

  async function handleCapture(event) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setError("");
    setResult(null);

    if (images.length >= 6) {
      setError("Maximum 6 evidence images allowed.");
      return;
    }

    const previewUrl = URL.createObjectURL(file);

    const newImage = {
      id: `${Date.now()}-${Math.random()}`,
      file,
      previewUrl,
    };

    const updatedImages = [
      ...images,
      newImage,
    ];

    setImages(updatedImages);

    /*
     * Mobile Field Inspection:
     *
     * The camera capture itself is treated as
     * the scan event.
     *
     * The inspector does NOT need to press
     * another INSPECT button.
     *
     * We automatically send the captured
     * evidence to the ProScan inspection engine.
     */

    setAnalyzing(true);
    setScanStage("SCANNING PACKAGE");

    /*
     * Small delay so the inspector can actually
     * see the scanning state before the request
     * starts.
     */
    setTimeout(() => {
      submitInspection(updatedImages);
    }, 700);
  }

  function removeImage(id) {
    setImages((current) => {
      const target = current.find(
        (item) => item.id === id
      );

      if (target?.previewUrl) {
        URL.revokeObjectURL(
          target.previewUrl
        );
      }

      return current.filter(
        (item) => item.id !== id
      );
    });
  }

  function retakeLast() {
    if (!images.length) {
      openCamera();
      return;
    }

    const lastImage =
      images[images.length - 1];

    if (lastImage?.previewUrl) {
      URL.revokeObjectURL(
        lastImage.previewUrl
      );
    }

    setImages((current) =>
      current.slice(0, -1)
    );

    setResult(null);
    setError("");
    setScanStage("");

    setTimeout(() => {
      openCamera();
    }, 50);
  }

  function clearInspection() {
    images.forEach((item) => {
      if (item.previewUrl) {
        URL.revokeObjectURL(
          item.previewUrl
        );
      }
    });

    setImages([]);
    setResult(null);
    setError("");
    setScanStage("");
    setAnalyzing(false);
  }

  async function submitInspection(
    capturedImages = images
  ) {
    if (!capturedImages.length) {
      setError(
        "Please capture at least one product image first."
      );

      setAnalyzing(false);
      setScanStage("");

      return;
    }

    setAnalyzing(true);
    setError("");
    setResult(null);

    try {
      /*
       * STEP 1
       * Package the captured evidence.
       */

      setScanStage("READING PACKAGE");

      const formData = new FormData();

      capturedImages.forEach(
        (item, index) => {
          formData.append(
            "images",
            item.file,
            item.file.name ||
              `mobile-evidence-${index + 1}.jpg`
          );
        }
      );

      /*
       * IMPORTANT:
       *
       * Explicitly identify this as a mobile
       * inspection so the backend can broadcast
       * the completed inspection to the laptop.
       */

      formData.append(
        "source",
        "mobile"
      );

      console.log(
        "[ProScan Mobile] Sending",
        capturedImages.length,
        "evidence images to:",
        `${API_URL}/api/inspections/analyze`
      );

      console.log(
        "[ProScan Mobile] Inspection source: mobile"
      );

      /*
       * STEP 2
       * Give the UI a short transition before
       * contacting the inspection engine.
       */

      await new Promise((resolve) =>
        setTimeout(resolve, 500)
      );

      /*
       * STEP 3
       * Backend pipeline:
       *
       * OpenCV / image processing
       *        ↓
       * Gemini Vision
       *        ↓
       * Rule Engine
       *        ↓
       * Evidence assessment
       *        ↓
       * MongoDB
       */

      setScanStage(
        "CHECKING LEGAL METROLOGY RULES"
      );

      const response = await fetch(
        `${API_URL}/api/inspections/analyze`,
        {
          method: "POST",
          body: formData,
        }
      );

      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error(
          "The ProScan server returned an invalid response."
        );
      }

      console.log(
        "[ProScan Mobile] Backend response:",
        data
      );

      if (
        !response.ok ||
        !data?.success
      ) {
        throw new Error(
          data?.message ||
            "Inspection analysis failed."
        );
      }

      const inspection =
        data.inspection;

      if (
        !inspection?.items?.length
      ) {
        throw new Error(
          "Inspection completed but no result was returned."
        );
      }

      /*
       * STEP 4
       * Result successfully returned.
       */

      setScanStage(
        "BUILDING INSPECTION EVIDENCE"
      );

      await new Promise((resolve) =>
        setTimeout(resolve, 500)
      );

      console.log(
        "[ProScan Mobile] Inspection completed:",
        inspection
      );

      setScanStage(
        "INSPECTION COMPLETE"
      );

      setResult(inspection);
    } catch (err) {
      console.error(
        "[ProScan Mobile] Inspection error:",
        err
      );

      if (
        err?.message?.includes(
          "Failed to fetch"
        )
      ) {
        setError(
          "Cannot connect to the ProScan laptop backend. Make sure the laptop backend is running and both devices are on the same Wi-Fi."
        );
      } else {
        setError(
          err?.message ||
            "Unable to complete inspection."
        );
      }

      setScanStage("");
    } finally {
      setAnalyzing(false);
    }
  }

  /*
   * ---------------------------------------------------------
   * RESULT DATA
   * ---------------------------------------------------------
   */

  const items =
    result?.items || [];

  const primaryItem =
    items[0] || {};

  const analyses = items
    .map(
      (item) =>
        item?.analysis
    )
    .filter(Boolean);

  const compliances = items
    .map(
      (item) =>
        item?.compliance
    )
    .filter(Boolean);

  const firstAnalysis =
    analyses[0] || {};

  const firstCompliance =
    compliances[0] || {};

  function firstValue(field) {
    for (const analysis of analyses) {
      if (
        analysis?.[field] !==
          undefined &&
        analysis?.[field] !== null &&
        String(
          analysis[field]
        ).trim() !== ""
      ) {
        return analysis[field];
      }
    }

    return "—";
  }

  const productName =
    firstValue("productName");

  const category =
    firstValue("category");

  const brand =
    firstValue("brand");

  const manufacturer =
    firstValue("manufacturer");

  const packerImporter =
    firstValue("packerImporter");

  const mrp =
    firstValue("mrp");

  const netQuantity =
    firstValue("netQuantity");

  const countryOfOrigin =
    firstValue("countryOfOrigin");

  const customerCare =
    firstValue("customerCare");

  const dateInformation =
    firstValue("dateInformation");

  const declarations = [
    ...new Set(
      analyses.flatMap(
        (analysis) =>
          Array.isArray(
            analysis?.declarationsFound
          )
            ? analysis.declarationsFound
            : []
      )
    ),
  ];

  const observedIssues =
    analyses.flatMap(
      (analysis) =>
        Array.isArray(
          analysis?.observedIssues
        )
          ? analysis.observedIssues
          : []
    );

  const visualSummaries = [
    ...new Set(
      analyses
        .map(
          (analysis) =>
            analysis?.visualSummary
        )
        .filter(Boolean)
    ),
  ];

  const evidenceObjects = analyses
    .map(
      (analysis) =>
        analysis?.evidence
    )
    .filter(Boolean);

  const visiblePanels = [
    ...new Set(
      evidenceObjects.flatMap(
        (evidence) =>
          Array.isArray(
            evidence?.visiblePanels
          )
            ? evidence.visiblePanels
            : []
      )
    ),
  ];

  const missingFromView = [
    ...new Set(
      evidenceObjects.flatMap(
        (evidence) =>
          Array.isArray(
            evidence?.missingFromView
          )
            ? evidence.missingFromView
            : []
      )
    ),
  ];

  const overallStatus =
    compliances.find(
      (compliance) =>
        compliance?.overallStatus
    )?.overallStatus ||
    "REVIEW";

  const scores = compliances
    .map(
      (compliance) =>
        Number(
          compliance?.complianceScore
        )
    )
    .filter(
      (score) =>
        Number.isFinite(score)
    );

  const averageScore =
    scores.length
      ? Math.round(
          scores.reduce(
            (sum, score) =>
              sum + score,
            0
          ) / scores.length
        )
      : 0;

  /*
   * ---------------------------------------------------------
   * UI
   * ---------------------------------------------------------
   */

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="mx-auto min-h-screen w-full max-w-xl px-4 py-5">

        {/* HEADER */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck
                size={22}
                className="text-cyan-400"
              />

              <span className="text-lg font-semibold tracking-wide">
                PROSCAN
              </span>
            </div>

            <p className="mt-1 text-xs text-zinc-500">
              Mobile Field Inspector
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            ONLINE
          </div>
        </div>

        {/* CAMERA INPUT */}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleCapture}
          className="hidden"
        />

        {/* START SCREEN */}
        {!images.length &&
          !result && (
            <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/60">
              <div className="flex min-h-[55vh] flex-col items-center justify-center px-6 py-12 text-center">

                <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full border border-cyan-400/20 bg-cyan-400/10">
                  <Camera
                    size={42}
                    className="text-cyan-400"
                  />
                </div>

                <h1 className="text-2xl font-semibold">
                  Mobile Field Inspection
                </h1>

                <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500">
                  Scan a packaged commodity
                  using the inspector camera.
                  ProScan automatically reads
                  declarations, checks applicable
                  Legal Metrology requirements,
                  and builds inspection evidence.
                </p>

                <button
                  type="button"
                  onClick={openCamera}
                  className="mt-8 flex w-full items-center justify-center gap-3 rounded-2xl bg-cyan-400 px-6 py-4 font-semibold text-zinc-950 shadow-lg shadow-cyan-500/10 active:scale-[0.98]"
                >
                  <Camera size={21} />
                  START SCAN
                </button>

                <p className="mt-4 text-[11px] text-zinc-600">
                  Recommended: front + back +
                  side panels.
                </p>
              </div>
            </div>
          )}

        {/* SCANNING / PROCESSING */}
        {analyzing && (
          <div className="overflow-hidden rounded-3xl border border-cyan-500/30 bg-cyan-500/5">

            <div className="relative aspect-[4/5] overflow-hidden bg-black">

              {images.length > 0 &&
                images[
                  images.length - 1
                ]?.previewUrl && (
                  <img
                    src={
                      images[
                        images.length - 1
                      ].previewUrl
                    }
                    alt="Scanning product"
                    className="h-full w-full object-contain opacity-80"
                  />
                )}

              {/* DARK OVERLAY */}
              <div className="absolute inset-0 bg-black/20" />

              {/* SCAN FRAME */}
              <div className="absolute inset-8 border border-cyan-400/40">

                <div className="absolute left-0 top-0 h-8 w-8 border-l-2 border-t-2 border-cyan-400" />

                <div className="absolute right-0 top-0 h-8 w-8 border-r-2 border-t-2 border-cyan-400" />

                <div className="absolute bottom-0 left-0 h-8 w-8 border-b-2 border-l-2 border-cyan-400" />

                <div className="absolute bottom-0 right-0 h-8 w-8 border-b-2 border-r-2 border-cyan-400" />

              </div>

              {/* ANIMATED SCAN LINE */}
              <div
                className="pointer-events-none absolute left-8 right-8 h-[2px] bg-cyan-400 shadow-[0_0_18px_5px_rgba(34,211,238,0.55)]"
                style={{
                  animation:
                    "proscan-scan-line 1.8s ease-in-out infinite",
                }}
              />

              {/* TOP STATUS */}
              <div className="absolute left-1/2 top-5 -translate-x-1/2 whitespace-nowrap rounded-full border border-cyan-400/30 bg-black/70 px-4 py-2 text-[10px] font-semibold tracking-[0.25em] text-cyan-300 backdrop-blur">
                {scanStage ||
                  "SCANNING"}
              </div>

              {/* BOTTOM STATUS */}
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-4 py-2 text-xs text-zinc-300 backdrop-blur">
                PROSCAN INSPECTION ENGINE
              </div>
            </div>

            {/* ENGINE STATUS */}
            <div className="p-5 text-center">

              <div className="flex items-center justify-center gap-2">
                <Loader2
                  size={18}
                  className="animate-spin text-cyan-400"
                />

                <p className="text-sm font-medium">
                  {scanStage ||
                    "Processing inspection"}
                </p>
              </div>

              <p className="mt-2 text-xs text-zinc-500">
                Vision → Declarations →
                Rule Engine → Evidence
              </p>

              <div className="mt-4 grid grid-cols-4 gap-2 text-[9px] uppercase tracking-wider">
                <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-2 py-2 text-cyan-300">
                  SEE
                </div>

                <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-2 py-2 text-cyan-300">
                  READ
                </div>

                <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-2 py-2 text-cyan-300">
                  CHECK
                </div>

                <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-2 py-2 text-cyan-300">
                  PROVE
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CAPTURED IMAGES */}
        {images.length > 0 &&
          !result &&
          !analyzing && (
            <div>

              <div className="mb-4 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4">
                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-sm font-medium">
                      Evidence captured
                    </p>

                    <p className="mt-1 text-xs text-zinc-500">
                      {images.length}/6
                      images
                    </p>
                  </div>

                  <CheckCircle2
                    size={22}
                    className="text-emerald-400"
                  />

                </div>
              </div>

              <div className="space-y-3">

                {images.map(
                  (item, index) => (
                    <div
                      key={item.id}
                      className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900"
                    >

                      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">

                        <span className="text-xs font-medium text-zinc-400">
                          Evidence image{" "}
                          {index + 1}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            removeImage(
                              item.id
                            )
                          }
                          className="text-xs text-red-400"
                        >
                          REMOVE
                        </button>

                      </div>

                      <img
                        src={
                          item.previewUrl
                        }
                        alt={`Product evidence ${
                          index + 1
                        }`}
                        className="max-h-[55vh] w-full object-contain"
                      />

                    </div>
                  )
                )}

              </div>

              {images.length < 6 && (
                <button
                  type="button"
                  onClick={openCamera}
                  disabled={analyzing}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 py-4 text-sm font-medium active:scale-[0.98]"
                >
                  <Camera size={18} />
                  SCAN ANOTHER PANEL
                </button>
              )}

              <button
                type="button"
                onClick={retakeLast}
                disabled={analyzing}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 py-4 text-sm font-medium active:scale-[0.98]"
              >
                <RotateCcw size={18} />
                RETAKE SCAN
              </button>

            </div>
          )}

        {/* ERROR */}
        {error && (
          <div className="mt-4 flex gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">

            <AlertTriangle
              size={20}
              className="shrink-0 text-red-400"
            />

            <div>
              <p className="text-sm font-medium text-red-300">
                Inspection Error
              </p>

              <p className="mt-1 text-xs leading-5 text-red-300/70">
                {error}
              </p>
            </div>

          </div>
        )}

        {/* RESULT */}
        {result &&
          primaryItem && (
            <div className="space-y-4">

              {/* HEADER */}
              <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/5 p-5">

                <div className="flex items-center gap-3">

                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/10">
                    <CheckCircle2
                      size={24}
                      className="text-emerald-400"
                    />
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-widest text-zinc-500">
                      Inspection Complete
                    </p>

                    <h2 className="mt-1 text-xl font-semibold">
                      {productName}
                    </h2>
                  </div>

                </div>

              </div>

              {/* SCORE */}
              <div className="grid grid-cols-2 gap-3">

                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
                  <p className="text-xs text-zinc-500">
                    Compliance
                  </p>

                  <p className="mt-2 text-lg font-semibold">
                    {overallStatus}
                  </p>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
                  <p className="text-xs text-zinc-500">
                    Score
                  </p>

                  <p className="mt-2 text-lg font-semibold text-cyan-400">
                    {averageScore}%
                  </p>
                </div>

              </div>

              {/* CAPTURE SUMMARY */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">

                <p className="text-xs uppercase tracking-widest text-zinc-500">
                  Evidence
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3">

                  <div>
                    <p className="text-xs text-zinc-600">
                      Images
                    </p>

                    <p className="mt-1 text-sm">
                      {images.length}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-zinc-600">
                      Panels
                    </p>

                    <p className="mt-1 text-sm">
                      {visiblePanels.length
                        ? visiblePanels.join(
                            ", "
                          )
                        : "—"}
                    </p>
                  </div>

                </div>
              </div>

              {/* EXTRACTED INFORMATION */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">

                <p className="text-xs uppercase tracking-widest text-zinc-500">
                  Extracted Information
                </p>

                <div className="mt-4 space-y-3 text-sm">

                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">
                      Product
                    </span>

                    <span className="text-right">
                      {productName}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">
                      Category
                    </span>

                    <span className="text-right">
                      {category}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">
                      Brand
                    </span>

                    <span className="text-right">
                      {brand}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">
                      Manufacturer
                    </span>

                    <span className="max-w-[65%] text-right">
                      {manufacturer}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">
                      Packer / Importer
                    </span>

                    <span className="max-w-[65%] text-right">
                      {packerImporter}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">
                      Net Quantity
                    </span>

                    <span className="text-right">
                      {netQuantity}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">
                      MRP
                    </span>

                    <span className="max-w-[65%] text-right">
                      {mrp}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">
                      Country of Origin
                    </span>

                    <span className="text-right">
                      {countryOfOrigin}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">
                      Customer Care
                    </span>

                    <span className="max-w-[65%] text-right">
                      {customerCare}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-500">
                      Date Information
                    </span>

                    <span className="max-w-[65%] text-right">
                      {dateInformation}
                    </span>
                  </div>

                </div>
              </div>

              {/* DECLARATIONS */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">

                <p className="text-xs uppercase tracking-widest text-zinc-500">
                  Declarations Detected
                </p>

                {declarations.length ? (
                  <div className="mt-4 flex flex-wrap gap-2">

                    {declarations.map(
                      (
                        declaration,
                        index
                      ) => (
                        <span
                          key={`${declaration}-${index}`}
                          className="rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-300"
                        >
                          {declaration}
                        </span>
                      )
                    )}

                  </div>
                ) : (
                  <p className="mt-3 text-sm text-zinc-500">
                    No declarations
                    returned.
                  </p>
                )}

              </div>

              {/* VISUAL OBSERVATION */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">

                <p className="text-xs uppercase tracking-widest text-zinc-500">
                  Visual Observation
                </p>

                <div className="mt-4 space-y-3">

                  {visualSummaries.map(
                    (
                      summary,
                      index
                    ) => (
                      <p
                        key={index}
                        className="text-sm leading-6 text-zinc-400"
                      >
                        {summary}
                      </p>
                    )
                  )}

                </div>
              </div>

              {/* MISSING FROM VIEW */}
              {missingFromView.length >
                0 && (
                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">

                  <p className="text-xs uppercase tracking-widest text-amber-400">
                    Missing From View
                  </p>

                  <ul className="mt-3 space-y-2">

                    {missingFromView.map(
                      (
                        item,
                        index
                      ) => (
                        <li
                          key={index}
                          className="text-sm leading-5 text-zinc-400"
                        >
                          • {item}
                        </li>
                      )
                    )}

                  </ul>
                </div>
              )}

              {/* OBSERVED ISSUES */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">

                <p className="text-xs uppercase tracking-widest text-zinc-500">
                  Observed Issues
                </p>

                {observedIssues.length ? (
                  <div className="mt-4 space-y-3">

                    {observedIssues.map(
                      (
                        issue,
                        index
                      ) => (
                        <div
                          key={index}
                          className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4"
                        >

                          <div className="flex items-start justify-between gap-3">

                            <p className="text-sm font-medium">
                              {issue?.title ||
                                "Observed issue"}
                            </p>

                            {issue?.severity && (
                              <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-1 text-[10px] uppercase text-amber-400">
                                {issue.severity}
                              </span>
                            )}

                          </div>

                          {issue?.description && (
                            <p className="mt-2 text-xs leading-5 text-zinc-500">
                              {
                                issue.description
                              }
                            </p>
                          )}

                          {issue?.evidence && (
                            <p className="mt-2 text-xs leading-5 text-zinc-600">
                              Evidence:{" "}
                              {
                                issue.evidence
                              }
                            </p>
                          )}

                        </div>
                      )
                    )}

                  </div>
                ) : (
                  <p className="mt-3 text-sm text-zinc-500">
                    No observed issues
                    returned.
                  </p>
                )}

              </div>

              {/* ENGINE */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">

                <div className="flex items-center justify-between">

                  <div>

                    <p className="text-xs uppercase tracking-widest text-zinc-500">
                      Rule Engine
                    </p>

                    <p className="mt-2 text-sm font-medium">
                      {firstCompliance?.engineVersion ||
                        "LM-PCR-2011-2026.1"}
                    </p>

                  </div>

                  <ShieldCheck
                    size={22}
                    className="text-cyan-400"
                  />

                </div>

              </div>

              {/* NEW INSPECTION */}
              <button
                type="button"
                onClick={clearInspection}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-400 px-5 py-4 font-semibold text-zinc-950"
              >
                <Camera size={19} />
                NEW INSPECTION
              </button>

            </div>
          )}

        {/* FOOTER */}
        <div className="py-6 text-center text-[10px] uppercase tracking-widest text-zinc-700">
          ProScan • Scan. Check. Prove. Act.
        </div>

      </div>

      {/* SCAN LINE ANIMATION */}
      <style>
        {`
          @keyframes proscan-scan-line {
            0% {
              top: 8%;
              opacity: 0.25;
            }

            50% {
              top: 92%;
              opacity: 1;
            }

            100% {
              top: 8%;
              opacity: 0.25;
            }
          }
        `}
      </style>
    </div>
  );
}