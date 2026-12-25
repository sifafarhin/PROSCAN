import { API_BASE_URL } from "../api/inspectionApi";
import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileImage,
  ImagePlus,
  Loader2,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
  Zap,
} from "lucide-react";

import { analyzeImageQuality } from "../services/opencvService";

const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:5003`;

const MAX_IMAGES = 6;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function formatBytes(bytes = 0) {
  if (!bytes) return "0 KB";

  const mb = bytes / (1024 * 1024);

  if (mb >= 1) {
    return `${mb.toFixed(2)} MB`;
  }

  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function getStatusClass(status) {
  switch (status) {
    case "COMPLIANT":
      return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20";

    case "NON_COMPLIANT":
      return "text-red-400 bg-red-400/10 border-red-400/20";

    case "REVIEW_REQUIRED":
      return "text-amber-400 bg-amber-400/10 border-amber-400/20";

    default:
      return "text-slate-400 bg-slate-400/10 border-slate-400/20";
  }
}

function getSeverityClass(severity) {
  switch (severity) {
    case "critical":
      return "text-red-400 bg-red-400/10 border-red-400/20";

    case "high":
      return "text-orange-400 bg-orange-400/10 border-orange-400/20";

    case "medium":
      return "text-amber-400 bg-amber-400/10 border-amber-400/20";

    case "low":
      return "text-blue-400 bg-blue-400/10 border-blue-400/20";

    default:
      return "text-slate-400 bg-slate-400/10 border-slate-400/20";
  }
}

function getQualityClass(status) {
  switch (status) {
    case "GOOD":
      return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20";

    case "MODERATE":
      return "text-amber-400 bg-amber-400/10 border-amber-400/20";

    case "POOR":
      return "text-red-400 bg-red-400/10 border-red-400/20";

    default:
      return "text-slate-400 bg-slate-400/10 border-slate-400/20";
  }
}

function getScoreClass(score) {
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-amber-400";
  return "text-red-400";
}

function normalizeArray(value) {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  return [value];
}

function ResultRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/5 py-3 last:border-b-0">
      <span className="text-xs uppercase tracking-wider text-slate-500">
        {label}
      </span>

      <span className="max-w-[65%] text-right text-sm text-slate-200">
        {value || "Not detected"}
      </span>
    </div>
  );
}

function QualityBadge({ quality }) {
  if (!quality) return null;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${getQualityClass(
        quality.overallStatus
      )}`}
    >
      <Zap size={13} />

      OpenCV {quality.qualityScore}/100
    </div>
  );
}

export default function Inspections() {
  const fileInputRef = useRef(null);

  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [imageQuality, setImageQuality] = useState({});

  const [qualityLoading, setQualityLoading] = useState(false);
  const [qualityProgress, setQualityProgress] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [inspection, setInspection] = useState(null);
  const [expandedItems, setExpandedItems] = useState({});

  /*
   * Create preview URLs whenever the selected files change.
   */
  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));

    setPreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [files]);

  /*
   * Analyze images using OpenCV whenever files change.
   */
  useEffect(() => {
    let cancelled = false;

    async function runQualityAnalysis() {
      if (!files.length) {
        setImageQuality({});
        setQualityProgress(0);
        return;
      }

      setQualityLoading(true);
      setQualityProgress(0);

      const results = {};

      for (let index = 0; index < files.length; index += 1) {
        if (cancelled) return;

        const file = files[index];

        try {
          const result = await analyzeImageQuality(file);

          if (!cancelled) {
            results[file.name + file.size + file.lastModified] = result;
            setImageQuality({ ...results });
            setQualityProgress(
              Math.round(((index + 1) / files.length) * 100)
            );
          }
        } catch (analysisError) {
          console.error(
            `OpenCV analysis failed for ${file.name}:`,
            analysisError
          );

          if (!cancelled) {
            results[file.name + file.size + file.lastModified] = {
              qualityScore: null,
              overallStatus: "UNAVAILABLE",
              resolution: {
                width: 0,
                height: 0,
              },
              blur: {
                variance: 0,
                status: "UNKNOWN",
              },
              brightness: {
                value: 0,
                status: "UNKNOWN",
              },
              contrast: {
                value: 0,
                status: "UNKNOWN",
              },
              recommendations: [
                "Image quality analysis was unavailable. You can still continue with inspection.",
              ],
            };

            setImageQuality({ ...results });
            setQualityProgress(
              Math.round(((index + 1) / files.length) * 100)
            );
          }
        }
      }

      if (!cancelled) {
        setQualityLoading(false);
      }
    }

    runQualityAnalysis();

    return () => {
      cancelled = true;
    };
  }, [files]);

  function getFileKey(file) {
    return `${file.name}${file.size}${file.lastModified}`;
  }

  /*
   * Add files sequentially.
   *
   * This allows:
   * Select 2 images
   * -> Add More
   * -> Select 2 more
   * -> Add More
   * -> Select remaining images
   */
  function handleFiles(event) {
    const selectedFiles = Array.from(event.target.files || []);

    if (!selectedFiles.length) return;

    setError("");

    setFiles((currentFiles) => {
      const existingKeys = new Set(currentFiles.map(getFileKey));

      const validFiles = [];

      for (const file of selectedFiles) {
        if (!file.type.startsWith("image/")) {
          setError(`${file.name} is not an image file.`);
          continue;
        }

        if (file.size > MAX_FILE_SIZE) {
          setError(
            `${file.name} is larger than 10 MB. Please choose a smaller image.`
          );
          continue;
        }

        const key = getFileKey(file);

        if (existingKeys.has(key)) {
          continue;
        }

        existingKeys.add(key);
        validFiles.push(file);
      }

      const remainingSlots = MAX_IMAGES - currentFiles.length;

      return [
        ...currentFiles,
        ...validFiles.slice(0, Math.max(remainingSlots, 0)),
      ];
    });

    /*
     * Reset input so selecting the same file again
     * can trigger onChange.
     */
    event.target.value = "";
  }

  function removeFile(index) {
    setFiles((currentFiles) =>
      currentFiles.filter((_, fileIndex) => fileIndex !== index)
    );

    setError("");
  }

  function clearAll() {
    setFiles([]);
    setPreviews([]);
    setImageQuality({});
    setInspection(null);
    setExpandedItems({});
    setError("");
    setQualityProgress(0);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function openFilePicker() {
    if (files.length >= MAX_IMAGES) {
      setError(`You can upload a maximum of ${MAX_IMAGES} images.`);
      return;
    }

    fileInputRef.current?.click();
  }

  async function handleSubmit() {
    if (!files.length) {
      setError("Please upload at least one product image.");
      return;
    }

    setSubmitting(true);
    setError("");
    setInspection(null);
    setExpandedItems({});

    try {
        sessionStorage.setItem("proscan_local_upload", "true");
      const formData = new FormData();

      /*
       * Backend expects:
       * images
       *
       * One field per image.
       */
      files.forEach((file) => {
        formData.append("images", file);
      });

      const response = await 
      axios.post(
        `${API_BASE_URL}/inspections/analyze`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          timeout: 180000,
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Inspection analysis failed."
        );
      }

      const inspectionResult = response.data.inspection;

      /*
       * Attach frontend OpenCV data to each returned item.
       * This does not replace backend AI/rule-engine results.
       */
      if (inspectionResult?.items) {
        inspectionResult.items = inspectionResult.items.map((item, index) => {
          const originalFile = files[index];

          return {
            ...item,
            opencvQuality: originalFile
              ? imageQuality[getFileKey(originalFile)] || null
              : null,
          };
        });
      }

      setInspection(inspectionResult);

      /*
       * Expand the first product automatically.
       */
      if (inspectionResult?.items?.length) {
        setExpandedItems({
          0: true,
        });
      }
    } catch (submitError) {
      console.error("Inspection submission error:", submitError);

      const backendMessage =
        submitError?.response?.data?.message ||
        submitError?.message ||
        "Unable to analyze the inspection.";

      setError(backendMessage);
    } finally {
      setSubmitting(false);
    }
  }

  function toggleItem(index) {
    setExpandedItems((current) => ({
      ...current,
      [index]: !current[index],
    }));
  }

  const totalImages = files.length;

  const summary = inspection?.summary;

  return (
    <div className="min-h-full bg-[#07090d] text-white">
      <div className="mx-auto max-w-[1500px] space-y-6 p-4 md:p-6 lg:p-8">
        {/* ========================================================= */}
        {/* HEADER */}
        {/* ========================================================= */}

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10">
                <ScanLine size={18} className="text-cyan-400" />
              </div>

              <span className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">
                Inspection Engine
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
              Product Inspections
            </h1>

            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              Upload packaged commodity images and let ProScan extract
              declarations, evaluate image quality, detect potential issues,
              and run the deterministic compliance rule engine.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/5 px-4 py-2.5">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />

              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Engine Online
              </span>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* ERROR */}
        {/* ========================================================= */}

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-400/20 bg-red-400/5 p-4">
            <AlertCircle
              size={19}
              className="mt-0.5 shrink-0 text-red-400"
            />

            <div className="flex-1">
              <p className="text-sm font-semibold text-red-300">
                Inspection Error
              </p>

              <p className="mt-1 text-sm text-red-200/70">{error}</p>
            </div>

            <button
              onClick={() => setError("")}
              className="rounded-lg p-1 text-slate-500 transition hover:bg-white/5 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* ========================================================= */}
        {/* UPLOAD PANEL */}
        {/* ========================================================= */}

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b0f15] shadow-2xl shadow-black/20">
          <div className="flex flex-col gap-4 border-b border-white/5 p-5 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Upload size={18} className="text-cyan-400" />

                <h2 className="font-semibold">Upload Product Images</h2>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Upload up to 6 clear images of the packaged commodity.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>
                {totalImages}/{MAX_IMAGES} images
              </span>

              <span className="h-1 w-1 rounded-full bg-slate-700" />

              <span>10 MB max / image</span>
            </div>
          </div>

          <div className="p-5">
            {files.length === 0 ? (
              /* EMPTY DROP AREA */
              <button
                type="button"
                onClick={openFilePicker}
                className="group flex min-h-[300px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.02]"
              >
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 transition group-hover:scale-105">
                  <ImagePlus size={28} className="text-cyan-400" />
                </div>

                <h3 className="text-base font-semibold text-slate-200">
                  Select packaged commodity images
                </h3>

                <p className="mt-2 max-w-md text-center text-sm text-slate-500">
                  Capture clear front, back and side panels where possible.
                  ProScan will analyze each uploaded image individually.
                </p>

                <span className="mt-5 rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-5 py-2.5 text-sm font-semibold text-cyan-300 transition group-hover:bg-cyan-400/15">
                  Choose Images
                </span>
              </button>
            ) : (
              <>
                {/* IMAGE GRID */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {files.map((file, index) => {
                    const quality = imageQuality[getFileKey(file)];
                    const preview = previews[index];

                    return (
                      <div
                        key={getFileKey(file)}
                        className="group overflow-hidden rounded-2xl border border-white/10 bg-[#090d13]"
                      >
                        {/* IMAGE */}
                        <div className="relative aspect-[4/3] overflow-hidden bg-black">
                          {preview && (
                            <img
                              src={preview}
                              alt={`Product image ${index + 1}`}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                            />
                          )}

                          <div className="absolute left-3 top-3 rounded-lg border border-white/10 bg-black/70 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
                            Image {index + 1}
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFile(index)}
                            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-black/70 text-slate-300 backdrop-blur transition hover:bg-red-500/20 hover:text-red-400"
                            title="Remove image"
                          >
                            <X size={15} />
                          </button>
                        </div>

                        {/* IMAGE INFO */}
                        <div className="space-y-3 p-4">
                          <div>
                            <p className="truncate text-sm font-medium text-slate-200">
                              {file.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-600">
                              {formatBytes(file.size)}
                            </p>
                          </div>

                          {quality ? (
                            <div className="space-y-2">
                              <QualityBadge quality={quality} />

                              {quality.qualityScore !== null && (
                                <div className="grid grid-cols-3 gap-2">
                                  <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2">
                                    <p className="text-[9px] uppercase tracking-wider text-slate-600">
                                      Blur
                                    </p>

                                    <p className="mt-1 text-[11px] font-semibold text-slate-300">
                                      {quality.blur?.status || "N/A"}
                                    </p>
                                  </div>

                                  <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2">
                                    <p className="text-[9px] uppercase tracking-wider text-slate-600">
                                      Light
                                    </p>

                                    <p className="mt-1 text-[11px] font-semibold text-slate-300">
                                      {quality.brightness?.status || "N/A"}
                                    </p>
                                  </div>

                                  <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2">
                                    <p className="text-[9px] uppercase tracking-wider text-slate-600">
                                      Contrast
                                    </p>

                                    <p className="mt-1 text-[11px] font-semibold text-slate-300">
                                      {quality.contrast?.status || "N/A"}
                                    </p>
                                  </div>
                                </div>
                              )}

                              {quality.recommendations?.length > 0 && (
                                <p className="text-[11px] leading-relaxed text-amber-400/80">
                                  {quality.recommendations[0]}
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <Loader2
                                size={13}
                                className="animate-spin text-cyan-400"
                              />

                              Analyzing image quality...
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* ADD MORE CARD */}
                  {files.length < MAX_IMAGES && (
                    <button
                      type="button"
                      onClick={openFilePicker}
                      className="flex min-h-[250px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.01] transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.02]"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03]">
                        <ImagePlus size={21} className="text-slate-400" />
                      </div>

                      <p className="mt-3 text-sm font-semibold text-slate-300">
                        Add More Images
                      </p>

                      <p className="mt-1 text-xs text-slate-600">
                        {MAX_IMAGES - files.length} slot
                        {MAX_IMAGES - files.length === 1 ? "" : "s"} remaining
                      </p>
                    </button>
                  )}
                </div>

                {/* OPENCV PROGRESS */}
                {qualityLoading && (
                  <div className="mt-5 rounded-xl border border-cyan-400/10 bg-cyan-400/[0.02] p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Zap size={15} className="text-cyan-400" />

                        <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                          OpenCV Image Quality Analysis
                        </span>
                      </div>

                      <span className="text-xs text-slate-500">
                        {qualityProgress}%
                      </span>
                    </div>

                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                        style={{
                          width: `${qualityProgress}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* ACTION BAR */}
                <div className="mt-5 flex flex-col gap-3 border-t border-white/5 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={clearAll}
                    disabled={submitting}
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <X size={15} />
                    Clear All
                  </button>

                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={submitting || qualityLoading}
                    className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-6 py-2.5 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Analyzing Products...
                      </>
                    ) : (
                      <>
                        <Sparkles size={16} />
                        Run ProScan Inspection
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* PROCESSING */}
        {/* ========================================================= */}

        {submitting && (
          <section className="overflow-hidden rounded-2xl border border-cyan-400/10 bg-[#0b0f15]">
            <div className="p-6">
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10">
                  <ScanLine
                    size={27}
                    className="animate-pulse text-cyan-400"
                  />

                  <div className="absolute inset-0 animate-ping rounded-2xl border border-cyan-400/10" />
                </div>

                <h3 className="mt-5 text-base font-semibold text-slate-200">
                  ProScan is analyzing your products
                </h3>

                <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-500">
                  Gemini Vision is extracting visible declarations and
                  observations. The deterministic rule engine will evaluate
                  each product against the configured Legal Metrology rule
                  definitions.
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  {[
                    "IMAGE",
                    "VISION",
                    "EXTRACTION",
                    "RULE ENGINE",
                    "EVIDENCE",
                  ].map((step) => (
                    <div
                      key={step}
                      className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-1.5 text-[9px] font-bold tracking-wider text-slate-500"
                    >
                      {step}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* RESULTS */}
        {/* ========================================================= */}

        {inspection && !submitting && (
          <section className="space-y-5">
            {/* RESULTS HEADER */}
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <ShieldCheck size={18} className="text-emerald-400" />

                  <span className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">
                    Inspection Complete
                  </span>
                </div>

                <h2 className="text-2xl font-bold">
                  Inspection Results
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Each uploaded product has been analyzed independently.
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#0b0f15] px-4 py-3">
                <p className="text-[9px] uppercase tracking-widest text-slate-600">
                  Batch ID
                </p>

                <p className="mt-1 font-mono text-xs text-slate-300">
                  {inspection.id || "N/A"}
                </p>
              </div>
            </div>

            {/* ===================================================== */}
            {/* SUMMARY CARDS */}
            {/* ===================================================== */}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-[#0b0f15] p-5">
                <p className="text-xs uppercase tracking-wider text-slate-600">
                  Products Scanned
                </p>

                <p className="mt-3 text-3xl font-bold text-slate-100">
                  {summary?.totalProducts ?? inspection.imageCount ?? 0}
                </p>

                <p className="mt-1 text-xs text-slate-600">
                  Individual image inspections
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0b0f15] p-5">
                <p className="text-xs uppercase tracking-wider text-slate-600">
                  Average Score
                </p>

                <p
                  className={`mt-3 text-3xl font-bold ${getScoreClass(
                    Number(summary?.averageScore || 0)
                  )}`}
                >
                  {summary?.averageScore ?? 0}
                  <span className="text-lg text-slate-600">%</span>
                </p>

                <p className="mt-1 text-xs text-slate-600">
                  Rule engine evaluation
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-400/10 bg-[#0b0f15] p-5">
                <p className="text-xs uppercase tracking-wider text-slate-600">
                  Compliant
                </p>

                <p className="mt-3 text-3xl font-bold text-emerald-400">
                  {summary?.compliant ?? 0}
                </p>

                <p className="mt-1 text-xs text-slate-600">
                  Passed configured checks
                </p>
              </div>

              <div className="rounded-2xl border border-amber-400/10 bg-[#0b0f15] p-5">
                <p className="text-xs uppercase tracking-wider text-slate-600">
                  Review Required
                </p>

                <p className="mt-3 text-3xl font-bold text-amber-400">
                  {summary?.reviewRequired ?? 0}
                </p>

                <p className="mt-1 text-xs text-slate-600">
                  Inspector verification needed
                </p>
              </div>
            </div>

            {/* ===================================================== */}
            {/* INDIVIDUAL PRODUCT RESULTS */}
            {/* ===================================================== */}

            <div className="space-y-4">
              {normalizeArray(inspection.items).map((item, index) => {
                const analysis = item.analysis || {};
                const compliance = item.compliance || {};
                const evidence = compliance.evidence || analysis.evidence || {};

                const isExpanded = !!expandedItems[index];

                const declarations = normalizeArray(
                  analysis.declarationsFound
                );

                const observedIssues = normalizeArray(
                  analysis.observedIssues
                );

                const ruleResults = normalizeArray(compliance.results);

                return (
                  <div
                    key={item.id || index}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b0f15]"
                  >
                    {/* PRODUCT HEADER */}
                    <button
                      type="button"
                      onClick={() => toggleItem(index)}
                      className="flex w-full items-center gap-4 p-5 text-left transition hover:bg-white/[0.02]"
                    >
                      {/* IMAGE THUMBNAIL */}
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black">
                        {previews[index] ? (
                          <img
                            src={previews[index]}
                            alt={`Product ${index + 1}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <FileImage
                              size={20}
                              className="text-slate-600"
                            />
                          </div>
                        )}
                      </div>

                      {/* MAIN INFO */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-white/5 bg-white/[0.03] px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                            Product {index + 1}
                          </span>

                          <span
                            className={`rounded-md border px-2 py-1 text-[9px] font-bold uppercase tracking-wider ${getStatusClass(
                              compliance.overallStatus
                            )}`}
                          >
                            {compliance.overallStatus || "REVIEW"}
                          </span>
                        </div>

                        <h3 className="mt-2 truncate text-base font-semibold text-slate-100">
                          {analysis.productName || "Unknown Product"}
                        </h3>

                        <p className="mt-1 truncate text-xs text-slate-500">
                          {analysis.brand || "Unknown Brand"}
                          {analysis.manufacturer
                            ? ` • ${analysis.manufacturer}`
                            : ""}
                        </p>
                      </div>

                      {/* SCORE */}
                      <div className="hidden text-right sm:block">
                        <p className="text-[9px] uppercase tracking-wider text-slate-600">
                          Score
                        </p>

                        <p
                          className={`mt-1 text-2xl font-bold ${getScoreClass(
                            Number(compliance.complianceScore || 0)
                          )}`}
                        >
                          {compliance.complianceScore ?? 0}%
                        </p>
                      </div>

                      {/* EXPAND */}
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/5 bg-white/[0.02] text-slate-500">
                        {isExpanded ? (
                          <ChevronUp size={17} />
                        ) : (
                          <ChevronDown size={17} />
                        )}
                      </div>
                    </button>

                    {/* PRODUCT DETAILS */}
                    {isExpanded && (
                      <div className="border-t border-white/5 p-5">
                        <div className="grid gap-5 xl:grid-cols-2">
                          {/* LEFT */}
                          <div className="space-y-5">
                            {/* BASIC DETAILS */}
                            <div className="rounded-xl border border-white/5 bg-black/10 p-4">
                              <div className="mb-2 flex items-center gap-2">
                                <FileImage
                                  size={15}
                                  className="text-cyan-400"
                                />

                                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                                  Extracted Product Information
                                </h4>
                              </div>

                              <div>
                                <ResultRow
                                  label="Product"
                                  value={analysis.productName}
                                />

                                <ResultRow
                                  label="Category"
                                  value={analysis.category}
                                />

                                <ResultRow
                                  label="Brand"
                                  value={analysis.brand}
                                />

                                <ResultRow
                                  label="Manufacturer"
                                  value={analysis.manufacturer}
                                />

                                <ResultRow
                                  label="Packer / Importer"
                                  value={analysis.packerImporter}
                                />

                                <ResultRow
                                  label="Net Quantity"
                                  value={analysis.netQuantity}
                                />

                                <ResultRow
                                  label="MRP"
                                  value={analysis.mrp}
                                />

                                <ResultRow
                                  label="Country of Origin"
                                  value={analysis.countryOfOrigin}
                                />

                                <ResultRow
                                  label="Customer Care"
                                  value={analysis.customerCare}
                                />

                                <ResultRow
                                  label="Date Information"
                                  value={analysis.dateInformation}
                                />
                              </div>
                            </div>

                            {/* DECLARATIONS */}
                            <div className="rounded-xl border border-white/5 bg-black/10 p-4">
                              <div className="mb-3 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <ShieldCheck
                                    size={15}
                                    className="text-emerald-400"
                                  />

                                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                                    Declarations Detected
                                  </h4>
                                </div>

                                <span className="rounded-md bg-white/5 px-2 py-1 text-[9px] text-slate-500">
                                  {declarations.length}
                                </span>
                              </div>

                              {declarations.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                  {declarations.map((declaration, declarationIndex) => {
                                    const text =
                                      typeof declaration === "string"
                                        ? declaration
                                        : declaration?.text ||
                                          declaration?.declaration ||
                                          JSON.stringify(declaration);

                                    return (
                                      <span
                                        key={declarationIndex}
                                        className="rounded-lg border border-emerald-400/10 bg-emerald-400/5 px-3 py-2 text-xs text-emerald-300/90"
                                      >
                                        {text}
                                      </span>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="text-xs text-slate-600">
                                  No declarations were confidently extracted
                                  from the visible image.
                                </p>
                              )}
                            </div>

                            {/* VISUAL SUMMARY */}
                            {analysis.visualSummary && (
                              <div className="rounded-xl border border-white/5 bg-black/10 p-4">
                                <div className="mb-2 flex items-center gap-2">
                                  <Sparkles
                                    size={15}
                                    className="text-purple-400"
                                  />

                                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                                    Visual Observation
                                  </h4>
                                </div>

                                <p className="text-sm leading-relaxed text-slate-400">
                                  {analysis.visualSummary}
                                </p>
                              </div>
                            )}
                          </div>

                          {/* RIGHT */}
                          <div className="space-y-5">
                            {/* OPENCV */}
                            {item.opencvQuality && (
                              <div className="rounded-xl border border-cyan-400/10 bg-cyan-400/[0.02] p-4">
                                <div className="mb-4 flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Zap
                                      size={15}
                                      className="text-cyan-400"
                                    />

                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                                      OpenCV Image Quality
                                    </h4>
                                  </div>

                                  <QualityBadge
                                    quality={item.opencvQuality}
                                  />
                                </div>

                                <div className="grid grid-cols-3 gap-3">
                                  <div className="rounded-xl border border-white/5 bg-black/10 p-3">
                                    <p className="text-[9px] uppercase tracking-wider text-slate-600">
                                      Blur
                                    </p>

                                    <p className="mt-1 text-xs font-semibold text-slate-300">
                                      {item.opencvQuality.blur?.status ||
                                        "N/A"}
                                    </p>

                                    <p className="mt-1 text-[10px] text-slate-600">
                                      Variance{" "}
                                      {item.opencvQuality.blur?.variance ??
                                        "—"}
                                    </p>
                                  </div>

                                  <div className="rounded-xl border border-white/5 bg-black/10 p-3">
                                    <p className="text-[9px] uppercase tracking-wider text-slate-600">
                                      Brightness
                                    </p>

                                    <p className="mt-1 text-xs font-semibold text-slate-300">
                                      {item.opencvQuality.brightness?.status ||
                                        "N/A"}
                                    </p>

                                    <p className="mt-1 text-[10px] text-slate-600">
                                      Value{" "}
                                      {item.opencvQuality.brightness?.value ??
                                        "—"}
                                    </p>
                                  </div>

                                  <div className="rounded-xl border border-white/5 bg-black/10 p-3">
                                    <p className="text-[9px] uppercase tracking-wider text-slate-600">
                                      Contrast
                                    </p>

                                    <p className="mt-1 text-xs font-semibold text-slate-300">
                                      {item.opencvQuality.contrast?.status ||
                                        "N/A"}
                                    </p>

                                    <p className="mt-1 text-[10px] text-slate-600">
                                      Value{" "}
                                      {item.opencvQuality.contrast?.value ??
                                        "—"}
                                    </p>
                                  </div>
                                </div>

                                {item.opencvQuality.resolution && (
                                  <p className="mt-3 text-[10px] text-slate-600">
                                    Resolution:{" "}
                                    {item.opencvQuality.resolution.width} ×{" "}
                                    {item.opencvQuality.resolution.height}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* EVIDENCE */}
                            <div className="rounded-xl border border-white/5 bg-black/10 p-4">
                              <div className="mb-3 flex items-center gap-2">
                                <FileImage
                                  size={15}
                                  className="text-cyan-400"
                                />

                                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                                  Evidence
                                </h4>
                              </div>

                              <div>
                                <ResultRow
                                  label="Image Coverage"
                                  value={evidence.imageCoverage}
                                />

                                <ResultRow
                                  label="Evidence Quality"
                                  value={evidence.evidenceQuality}
                                />

                                <ResultRow
                                  label="Visible Panels"
                                  value={
                                    normalizeArray(evidence.visiblePanels).join(
                                      ", "
                                    ) || "Not detected"
                                  }
                                />

                                <ResultRow
                                  label="Missing From View"
                                  value={
                                    normalizeArray(
                                      evidence.missingFromView
                                    ).join(", ") || "None reported"
                                  }
                                />
                              </div>
                            </div>

                            {/* OBSERVED ISSUES */}
                            <div className="rounded-xl border border-white/5 bg-black/10 p-4">
                              <div className="mb-3 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <AlertCircle
                                    size={15}
                                    className="text-amber-400"
                                  />

                                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                                    Observed Issues
                                  </h4>
                                </div>

                                <span className="rounded-md bg-white/5 px-2 py-1 text-[9px] text-slate-500">
                                  {observedIssues.length}
                                </span>
                              </div>

                              {observedIssues.length > 0 ? (
                                <div className="space-y-3">
                                  {observedIssues.map((issue, issueIndex) => (
                                    <div
                                      key={issueIndex}
                                      className="rounded-xl border border-white/5 bg-black/10 p-3"
                                    >
                                      <div className="flex items-start justify-between gap-3">
                                        <p className="text-sm font-medium text-slate-200">
                                          {issue.title ||
                                            issue.description ||
                                            "Observed issue"}
                                        </p>

                                        {issue.severity && (
                                          <span
                                            className={`shrink-0 rounded-md border px-2 py-1 text-[9px] font-bold uppercase ${getSeverityClass(
                                              issue.severity
                                            )}`}
                                          >
                                            {issue.severity}
                                          </span>
                                        )}
                                      </div>

                                      {issue.description && (
                                        <p className="mt-2 text-xs leading-relaxed text-slate-500">
                                          {issue.description}
                                        </p>
                                      )}

                                      {issue.evidence && (
                                        <p className="mt-2 text-[11px] text-slate-600">
                                          Evidence: {issue.evidence}
                                        </p>
                                      )}

                                      {issue.confidence !== undefined && (
                                        <p className="mt-1 text-[10px] text-slate-600">
                                          Confidence: {issue.confidence}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 rounded-xl border border-emerald-400/10 bg-emerald-400/[0.03] p-3">
                                  <CheckCircle2
                                    size={15}
                                    className="text-emerald-400"
                                  />

                                  <p className="text-xs text-emerald-300/80">
                                    No visual issues were observed by the AI
                                    analysis.
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* ================================================= */}
                        {/* RULE ENGINE RESULTS */}
                        {/* ================================================= */}

                        <div className="mt-5 rounded-xl border border-white/5 bg-black/10 p-4">
                          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-2">
                              <ShieldCheck
                                size={16}
                                className="text-cyan-400"
                              />

                              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                                Deterministic Rule Engine
                              </h4>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-lg border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${getStatusClass(
                                  compliance.overallStatus
                                )}`}
                              >
                                {compliance.overallStatus || "REVIEW REQUIRED"}
                              </span>

                              {compliance.overallSeverity && (
                                <span
                                  className={`rounded-lg border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${getSeverityClass(
                                    compliance.overallSeverity
                                  )}`}
                                >
                                  {compliance.overallSeverity}
                                </span>
                              )}

                              <span className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-1.5 text-[10px] text-slate-500">
                                {compliance.engineVersion ||
                                  "LM-PCR-2011-2026.1"}
                              </span>
                            </div>
                          </div>

                          {ruleResults.length > 0 ? (
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[700px] border-collapse">
                                <thead>
                                  <tr className="border-b border-white/5 text-left">
                                    <th className="px-3 py-3 text-[9px] font-semibold uppercase tracking-wider text-slate-600">
                                      Rule
                                    </th>

                                    <th className="px-3 py-3 text-[9px] font-semibold uppercase tracking-wider text-slate-600">
                                      Requirement
                                    </th>

                                    <th className="px-3 py-3 text-[9px] font-semibold uppercase tracking-wider text-slate-600">
                                      Status
                                    </th>

                                    <th className="px-3 py-3 text-[9px] font-semibold uppercase tracking-wider text-slate-600">
                                      Severity
                                    </th>

                                    <th className="px-3 py-3 text-[9px] font-semibold uppercase tracking-wider text-slate-600">
                                      Evidence
                                    </th>
                                  </tr>
                                </thead>

                                <tbody>
                                  {ruleResults.map((rule, ruleIndex) => (
                                    <tr
                                      key={rule.ruleId || ruleIndex}
                                      className="border-b border-white/5 last:border-b-0"
                                    >
                                      <td className="px-3 py-3 align-top">
                                        <span className="font-mono text-[10px] text-cyan-400">
                                          {rule.ruleId || "RULE"}
                                        </span>
                                      </td>

                                      <td className="px-3 py-3 align-top">
                                        <p className="text-xs font-medium text-slate-300">
                                          {rule.title ||
                                            rule.requirement ||
                                            "Compliance requirement"}
                                        </p>

                                        {rule.description && (
                                          <p className="mt-1 max-w-sm text-[10px] leading-relaxed text-slate-600">
                                            {rule.description}
                                          </p>
                                        )}
                                      </td>

                                      <td className="px-3 py-3 align-top">
                                        <span
                                          className={`inline-flex rounded-md border px-2 py-1 text-[9px] font-bold ${getStatusClass(
                                            rule.status
                                          )}`}
                                        >
                                          {rule.status || "REVIEW"}
                                        </span>
                                      </td>

                                      <td className="px-3 py-3 align-top">
                                        {rule.severity ? (
                                          <span
                                            className={`inline-flex rounded-md border px-2 py-1 text-[9px] font-bold uppercase ${getSeverityClass(
                                              rule.severity
                                            )}`}
                                          >
                                            {rule.severity}
                                          </span>
                                        ) : (
                                          <span className="text-xs text-slate-700">
                                            —
                                          </span>
                                        )}
                                      </td>

                                      <td className="px-3 py-3 align-top">
                                        <p className="max-w-sm text-[10px] leading-relaxed text-slate-500">
                                          {rule.evidence ||
                                            rule.reason ||
                                            "See inspection evidence."}
                                        </p>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-600">
                              No individual rule results were returned.
                            </p>
                          )}
                        </div>

                        {/* INSPECTOR NOTE */}
                        <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-400/10 bg-amber-400/[0.02] p-4">
                          <AlertCircle
                            size={16}
                            className="mt-0.5 shrink-0 text-amber-400"
                          />

                          <div>
                            <p className="text-xs font-semibold text-amber-300">
                              Inspector Verification
                            </p>

                            <p className="mt-1 text-xs leading-relaxed text-slate-500">
                              AI observations are evidence extraction and
                              visual analysis. Final enforcement decisions
                              should be verified by the authorized inspector
                              against the applicable rules and preserved
                              evidence.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* ========================================================= */}
            {/* NEW INSPECTION */}
            {/* ========================================================= */}

            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={clearAll}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-5 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-cyan-400/20 hover:bg-cyan-400/5 hover:text-cyan-300"
              >
                <ScanLine size={16} />
                Start New Inspection
              </button>
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* INFO FOOTER */}
        {/* ========================================================= */}

        {!inspection && !submitting && (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-white/5 bg-[#0b0f15] p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-400/10">
                <Zap size={17} className="text-cyan-400" />
              </div>

              <h3 className="mt-4 text-sm font-semibold text-slate-300">
                OpenCV Quality Check
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Detects blur, lighting and contrast problems before the
                inspection proceeds.
              </p>
            </div>

            <div className="rounded-2xl border border-white/5 bg-[#0b0f15] p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-400/10">
                <Sparkles size={17} className="text-purple-400" />
              </div>

              <h3 className="mt-4 text-sm font-semibold text-slate-300">
                AI Declaration Extraction
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Gemini Vision reads visible packaging information and records
                evidence without guessing unseen panels.
              </p>
            </div>

            <div className="rounded-2xl border border-white/5 bg-[#0b0f15] p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/10">
                <ShieldCheck size={17} className="text-emerald-400" />
              </div>

              <h3 className="mt-4 text-sm font-semibold text-slate-300">
                Deterministic Rule Engine
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Extracted information is evaluated by versioned rules rather
                than allowing AI to make the final legal decision.
              </p>
            </div>
          </div>
        )}

        {/* HIDDEN FILE INPUT */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFiles}
          className="hidden"
        />
      </div>
    </div>
  );
}