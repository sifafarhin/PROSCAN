import {
  analyzeImageQuality,
  enhanceInspectionImage,
} from "../services/opencvService";

import { useEffect, useRef, useState } from "react";

import {
  Camera,
  CheckCircle2,
  ScanLine,
  ShieldCheck,
  X,
  RotateCcw,
  Loader2,
  AlertTriangle,
  Search,
  FileCheck2,
  Eye,
  Brain,
  Scale,
  Sparkles,
} from "lucide-react";

import { QRCodeSVG } from "qrcode.react";

const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:5003`;

export default function Scan() {
  /* Visual scan-line animation used only inside the existing camera frame. */
  const scanLineStyle = {
    animation: "proscanScanLine 2.4s ease-in-out infinite",
  };
  const mobileScanUrl =
    "http://10.237.121.192:5173/mobile-scan";

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");

  const [capturedImage, setCapturedImage] = useState(null);
  const [capturedBlob, setCapturedBlob] = useState(null);
  const [originalImage, setOriginalImage] = useState(null);

  const [opencvProcessing, setOpencvProcessing] = useState(false);
  const [opencvQuality, setOpencvQuality] = useState(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [result, setResult] = useState(null);
  const [scanStage, setScanStage] = useState("SEE");

  useEffect(() => {
  try {
    const stored =
      sessionStorage.getItem(
        "proscan_mobile_inspection"
      );

    if (stored) {
      const mobileInspection =
        JSON.parse(stored);

      const product =
        mobileInspection?.items?.[0];

      if (
        product?.analysis &&
        product?.compliance
      ) {
        const normalizedResult = {
          ...product,

          batchId:
            mobileInspection.id ||
            null,

          imageCount:
            mobileInspection.imageCount ||
            mobileInspection.items?.length ||
            1,

          batchSummary:
            mobileInspection.summary ||
            null,

          persisted:
            mobileInspection.persisted ??
            true,

          databaseId:
            mobileInspection.databaseId ||
            mobileInspection._id ||
            null,

          imageProcessing: {
            enhanced: true,
            engine: "OpenCV",
            source: "Mobile Inspection",
          },
        };

        setResult(normalizedResult);

        sessionStorage.removeItem(
          "proscan_mobile_inspection"
        );

        console.log(
          "[ProScan] Mobile inspection loaded into desktop:",
          normalizedResult
        );
      }
    }
  } catch (error) {
    console.error(
      "[ProScan] Could not load mobile inspection:",
      error
    );
  }

  return () => {
    stopCamera();
  };
}, []);

  /* ==========================================================
     CAMERA
  ========================================================== */

  useEffect(() => {
    if (!cameraOpen || !videoRef.current || !streamRef.current) {
      return;
    }

    const video = videoRef.current;
    const stream = streamRef.current;

    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;

    const startVideo = async () => {
      try {
        await video.play();
      } catch (playError) {
        console.warn(
          "[ProScan] Video autoplay warning:",
          playError
        );
      }

      console.log(
        "[ProScan] Active camera resolution:",
        video.videoWidth,
        "x",
        video.videoHeight
      );

      const track = stream.getVideoTracks?.()[0];

      console.log(
        "[ProScan] Camera settings:",
        track?.getSettings?.()
      );
    };

    if (video.readyState >= 1) {
      startVideo();
    } else {
      video.onloadedmetadata = startVideo;
    }

    return () => {
      video.onloadedmetadata = null;
    };
  }, [cameraOpen]);

  async function openCamera() {
    setCameraError("");
    setAnalysisError("");
    setScanStage("SEE");

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Camera access is not supported by this browser."
      );
      return;
    }

    try {
      const constraints = {
        video: {
          facingMode: { ideal: "environment" },
          width: { min: 1280, ideal: 1920, max: 3840 },
          height: { min: 720, ideal: 1080, max: 2160 },
          frameRate: { ideal: 30, max: 30 },
        },
        audio: false,
      };

      let stream;

      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (primaryError) {
        console.warn(
          "[ProScan] High-resolution camera request failed; using fallback:",
          primaryError
        );

        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            frameRate: { ideal: 30, max: 30 },
          },
          audio: false,
        });
      }

      const track = stream.getVideoTracks()[0];

      try {
        const capabilities = track.getCapabilities?.();
        const advanced = {};

        if (capabilities?.focusMode?.includes("continuous")) {
          advanced.focusMode = "continuous";
        }

        if (Object.keys(advanced).length > 0) {
          await track.applyConstraints({ advanced: [advanced] });
          console.log("[ProScan] Continuous autofocus enabled.");
        } else {
          console.log("[ProScan] Continuous autofocus is not exposed by this camera.");
        }
      } catch (focusError) {
        console.warn("[ProScan] Autofocus control unavailable:", focusError);
      }

      streamRef.current = stream;
      setCameraOpen(true);
    } catch (error) {
      console.error("[ProScan] Camera error:", error);
      setCameraError(
        "Camera access failed. Please allow camera permission and try again."
      );
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current
        .getTracks()
        .forEach((track) => {
          track.stop();
        });

      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.onloadedmetadata = null;
      videoRef.current.pause?.();
      videoRef.current.srcObject = null;
    }

    setCameraOpen(false);
  }

  /* ==========================================================
     CAPTURE + OPENCV
  ========================================================== */

  async function capturePhoto() {
    const video = videoRef.current;

    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError("Camera is not ready yet. Please try again.");
      return;
    }

    setCameraError("");
    setAnalysisError("");
    setResult(null);
    setScanStage("READ");
    setOpencvProcessing(true);

    try {
      const width = video.videoWidth;
      const height = video.videoHeight;

      console.log(`[ProScan] Capturing ${width}x${height}`);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext("2d", {
        willReadFrequently: true,
      });

      if (!context) {
        throw new Error("Unable to create camera capture context.");
      }

      context.drawImage(video, 0, 0, width, height);

      const rawBlob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Unable to create camera image."));
          },
          "image/jpeg",
          0.96
        );
      });

      setOriginalImage(URL.createObjectURL(rawBlob));

      console.log("[ProScan/OpenCV] Analyzing captured image quality...");

      const quality = await analyzeImageQuality(rawBlob);
      console.log("[ProScan/OpenCV] Quality:", quality);
      setOpencvQuality(quality);

      console.log("[ProScan/OpenCV] Enhancing captured image...");

      // Support both possible service return shapes:
      // 1) Blob
      // 2) { blob, preview, resolution }
      const enhancementResult =
        await enhanceInspectionImage(rawBlob);

      const finalBlob =
        enhancementResult?.blob ||
        (enhancementResult instanceof Blob
          ? enhancementResult
          : rawBlob);

      // Use the preview returned by OpenCV when available; otherwise
      // create a preview URL from the actual Blob.
      const previewUrl =
        typeof enhancementResult?.preview === "string"
          ? enhancementResult.preview
          : URL.createObjectURL(finalBlob);

      setCapturedBlob(finalBlob);
      setCapturedImage(previewUrl);
      setScanStage("CHECK");

      console.log(
        "[ProScan/OpenCV] Enhanced capture ready:",
        enhancementResult?.resolution || { width, height }
      );

      stopCamera();
    } catch (error) {
      console.error("[ProScan/OpenCV] Capture processing failed:", error);

      // OpenCV failure must never destroy the live inspection.
      // Fall back to the original high-resolution camera frame.
      try {
        const fallbackCanvas = document.createElement("canvas");
        fallbackCanvas.width = video.videoWidth;
        fallbackCanvas.height = video.videoHeight;

        const fallbackContext = fallbackCanvas.getContext("2d");

        if (!fallbackContext) {
          throw new Error("Unable to create fallback camera context.");
        }

        fallbackContext.drawImage(
          video,
          0,
          0,
          fallbackCanvas.width,
          fallbackCanvas.height
        );

        const fallbackBlob = await new Promise((resolve) => {
          fallbackCanvas.toBlob(
            resolve,
            "image/jpeg",
            0.96
          );
        });

        if (!fallbackBlob) {
          throw new Error("Unable to create fallback camera image.");
        }

        const fallbackUrl = URL.createObjectURL(fallbackBlob);

        setCapturedBlob(fallbackBlob);
        setCapturedImage(fallbackUrl);
        setScanStage("CHECK");

        console.warn(
          "[ProScan] Using original high-resolution camera image because OpenCV enhancement failed."
        );

        stopCamera();
      } catch (fallbackError) {
        console.error("[ProScan] Camera fallback failed:", fallbackError);
        setCameraError("Unable to capture the image. Please try again.");
      }
    } finally {
      setOpencvProcessing(false);
    }
  }

  /* ==========================================================
     RETAKE
  ========================================================== */

  function retakePhoto() {
    if (capturedImage) {
      URL.revokeObjectURL(capturedImage);
    }

    if (originalImage) {
      URL.revokeObjectURL(originalImage);
    }

    setCapturedImage(null);
    setCapturedBlob(null);
    setOriginalImage(null);
    setOpencvQuality(null);
    setResult(null);
    setAnalysisError("");
    setCameraError("");

    openCamera();
  }

  /* ==========================================================
     ANALYZE
  ========================================================== */

  async function analyzeInspection() {
    if (!capturedImage && !capturedBlob) {
      return;
    }

    setAnalyzing(true);
    setAnalysisError("");
    setResult(null);
    setScanStage("PROVE");

    try {
      /*
       * ======================================================
       * IMPORTANT:
       *
       * capturedImage is now the OpenCV-enhanced image.
       *
       * Gemini receives the enhanced evidence rather than
       * the original blurry camera frame.
       * ======================================================
       */

      const blob =
        capturedBlob ||
        (await (await fetch(capturedImage)).blob());

      /*
       * Multipart form.
       */

      const formData =
        new FormData();

      formData.append(
        "images",
        blob,
        "proscan-opencv-enhanced-capture.jpg"
      );

      console.log(
        "[ProScan] Sending OpenCV-enhanced live capture to inspection engine..."
      );

      /*
       * Send to backend.
       */

      const backendResponse =
        await fetch(
          `${API_URL}/api/inspections/analyze`,
          {
            method: "POST",
            body: formData,
          }
        );

      let data = null;

      try {
        data =
          await backendResponse.json();
      } catch {
        throw new Error(
          "The inspection server returned an invalid response."
        );
      }

      console.log(
        "[ProScan] Backend inspection response:",
        data
      );

      if (
        !backendResponse.ok ||
        !data?.success
      ) {
        throw new Error(
          data?.message ||
            "Inspection analysis failed."
        );
      }

      /*
       * ======================================================
       * BACKEND BATCH RESULT
       * ======================================================
       */

      const batchInspection =
        data?.inspection;

      if (!batchInspection) {
        throw new Error(
          "Inspection completed but no inspection result was returned."
        );
      }

      if (
        !Array.isArray(
          batchInspection.items
        ) ||
        batchInspection.items.length ===
          0
      ) {
        throw new Error(
          "Inspection completed but no analyzed product was returned."
        );
      }

      /*
       * Scan page displays the first live product.
       */

      const productResult =
        batchInspection.items[0];

      if (
        !productResult?.analysis ||
        !productResult?.compliance
      ) {
        console.error(
          "[ProScan] Incomplete product result:",
          productResult
        );

        throw new Error(
          "Inspection completed but the product analysis was incomplete."
        );
      }

      /*
       * ======================================================
       * NORMALIZE RESULT
       * ======================================================
       */

      const normalizedResult = {
        ...productResult,

        batchId:
          batchInspection.id ||
          null,

        imageCount:
          batchInspection.imageCount ||
          batchInspection.items.length,

        batchSummary:
          batchInspection.summary ||
          null,

        persisted:
          batchInspection.persisted ??
          true,

        databaseId:
          batchInspection.databaseId ||
          batchInspection._id ||
          null,

        /*
         * OpenCV metadata is attached locally so the
         * result page can show capture quality.
         */

        opencvQuality:
          opencvQuality || null,

        imageProcessing: {
          enhanced: true,
          engine: "OpenCV",
        },
      };

      console.log(
        "[ProScan] Product result received:",
        normalizedResult
      );

      console.log(
        "[ProScan] Compliance:",
        normalizedResult.compliance
          ?.overallStatus,
        "| Score:",
        normalizedResult.compliance
          ?.complianceScore
      );

      setScanStage("ACT");
      setResult(
        normalizedResult
      );
    } catch (error) {
      console.error(
        "[ProScan] Inspection analysis error:",
        error
      );

      if (
        error?.message?.includes(
          "Failed to fetch"
        )
      ) {
        setAnalysisError(
          "Cannot connect to ProScan backend. Make sure the backend is running on port 5003."
        );
      } else {
        setAnalysisError(
          error?.message ||
            "Unable to complete the inspection."
        );
      }
    } finally {
      setAnalyzing(false);
    }
  }

  /* ==========================================================
     NEW INSPECTION
  ========================================================== */

  function startNewInspection() {
    stopCamera();

    if (capturedImage) {
      URL.revokeObjectURL(
        capturedImage
      );
    }

    if (originalImage) {
      URL.revokeObjectURL(
        originalImage
      );
    }

    setCapturedImage(null);
    setCapturedBlob(null);
    setOriginalImage(null);
    setOpencvQuality(null);
    setResult(null);
    setAnalysisError("");
    setCameraError("");
    setAnalyzing(false);
    setOpencvProcessing(false);
    setScanStage("SEE");
  }

  return (
    <>
      <style>{`
        @keyframes proscanScanLine {
          0% {
            top: 6%;
            opacity: 0.25;
            transform: translateY(0) scaleX(0.96);
          }
          45% {
            opacity: 1;
            transform: translateY(0) scaleX(1);
          }
          50% {
            top: 88%;
            opacity: 1;
            transform: translateY(0) scaleX(1);
          }
          95% {
            opacity: 0.45;
            transform: translateY(0) scaleX(0.98);
          }
          100% {
            top: 6%;
            opacity: 0.25;
            transform: translateY(0) scaleX(0.96);
          }
        }

        @keyframes proscanScanGlow {
          0% {
            top: 6%;
            opacity: 0.12;
          }
          45% {
            opacity: 0.42;
          }
          50% {
            top: 88%;
            opacity: 0.48;
          }
          95% {
            opacity: 0.16;
          }
          100% {
            top: 6%;
            opacity: 0.12;
          }
        }

        @keyframes proscanScanPulse {
          0%, 100% {
            opacity: 0.35;
          }
          50% {
            opacity: 0.9;
          }
        }
      `}</style>

      <div className="space-y-6">

      {/* ======================================================
          MOBILE FIELD INSPECTION
      ======================================================= */}
      <div className="rounded-2xl border border-violet-500/20 bg-violet-500/[0.035] p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/[0.06]">
              <Camera size={19} className="text-violet-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-zinc-200">
                  Mobile Field Inspection
                </span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/[0.05] px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider text-emerald-400">
                  LIVE
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                Scan the QR code to continue this inspection on a phone.
              </p>
              <p className="mt-2 font-mono text-[9px] text-zinc-700">
                MOBILE FIELD MODE
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-[9px] uppercase tracking-[0.18em] text-zinc-600">
                Field Scanner
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Phone → ProScan Engine
              </p>
            </div>

            <div className="rounded-xl border border-zinc-700 bg-white p-2 shadow-lg">
              <QRCodeSVG
                value={mobileScanUrl}
                size={76}
                bgColor="#ffffff"
                fgColor="#09090b"
                level="M"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================
          PIPELINE
      ======================================================= */}

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">

        <div className="grid grid-cols-5 gap-2">

          <Step
            number="01"
            title="SEE"
            description="Visual capture"
            active={scanStage === "SEE"}
            complete={scanStage !== "SEE"}
          />

          <Step
            number="02"
            title="READ"
            description="Extract declarations"
            active={scanStage === "READ"}
            complete={
              scanStage === "CHECK" ||
              scanStage === "PROVE" ||
              scanStage === "ACT"
            }
          />

          <Step
            number="03"
            title="CHECK"
            description="Apply rules"
            active={scanStage === "CHECK"}
            complete={
              scanStage === "PROVE" ||
              scanStage === "ACT"
            }
          />

          <Step
            number="04"
            title="PROVE"
            description="Build evidence"
            active={scanStage === "PROVE"}
            complete={scanStage === "ACT"}
          />

          <Step
            number="05"
            title="ACT"
            description="Inspector decision"
            active={scanStage === "ACT"}
            complete={false}
          />

        </div>
      </div>

      {/* ======================================================
          RESULT
      ======================================================= */}

      {result ? (
        <InspectionResult
          inspection={result}
          onNewInspection={
            startNewInspection
          }
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">

          {/* ==================================================
              CAMERA CONSOLE
          =================================================== */}

          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#07090d]">

            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">

              <div className="flex items-center gap-3">

                <Camera
                  size={16}
                  className="text-zinc-400"
                />

                <span className="text-sm font-medium text-zinc-300">
                  Capture Console
                </span>

              </div>

              <span className="font-mono text-[10px] tracking-wider text-zinc-700">
                PROSCAN / CAM-01
              </span>

            </div>

            <div className="relative min-h-[570px] overflow-hidden">

              {/* =================================================
                  LIVE CAMERA
              ================================================== */}

              {cameraOpen && (
                <div className="absolute inset-0 bg-black">

                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />

                  <div className="pointer-events-none absolute inset-0">

                    <div className="absolute left-1/2 top-1/2 h-[62%] w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-violet-400/40">

                      <div className="absolute -left-px -top-px h-10 w-10 border-l-2 border-t-2 border-violet-400" />

                      <div className="absolute -right-px -top-px h-10 w-10 border-r-2 border-t-2 border-violet-400" />

                      <div className="absolute -bottom-px -left-px h-10 w-10 border-b-2 border-l-2 border-violet-400" />

                      <div className="absolute -bottom-px -right-px h-10 w-10 border-b-2 border-r-2 border-violet-400" />

                    </div>

                  </div>

                  <div className="absolute left-1/2 top-5 -translate-x-1/2 rounded-full border border-violet-400/20 bg-black/60 px-4 py-2 backdrop-blur">

                    <span className="font-mono text-[10px] tracking-[0.2em] text-violet-300">
                      LIVE CAPTURE
                    </span>

                  </div>

                  {/* CAMERA CONTROLS */}

                  <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-4">

                    <button
                      onClick={stopCamera}
                      className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-700 bg-black/70 text-zinc-300 backdrop-blur transition hover:border-zinc-500 hover:text-white"
                    >
                      <X size={18} />
                    </button>

                    <button
                      onClick={capturePhoto}
                      disabled={
                        opencvProcessing
                      }
                      className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white/80 bg-white text-black shadow-xl transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {opencvProcessing ? (
                        <Loader2
                          size={24}
                          className="animate-spin"
                        />
                      ) : (
                        <Camera
                          size={24}
                        />
                      )}
                    </button>

                  </div>

                  {/* OPENCV PROCESSING */}

                  {opencvProcessing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-sm">

                      <div className="rounded-2xl border border-violet-500/20 bg-zinc-950/90 px-6 py-5 text-center shadow-2xl">

                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/5">

                          <Sparkles
                            size={21}
                            className="text-violet-400"
                          />

                        </div>

                        <p className="mt-4 text-sm font-medium text-white">
                          Enhancing evidence
                        </p>

                        <p className="mt-1 text-xs text-zinc-500">
                          OpenCV is improving image quality...
                        </p>

                      </div>

                    </div>
                  )}

                </div>
              )}

              {/* =================================================
                  CAPTURED IMAGE
              ================================================== */}

              {!cameraOpen &&
                capturedImage && (
                  <div className="absolute inset-0 bg-black">

                    <img
                      src={capturedImage}
                      alt="Enhanced package evidence"
                      className="h-full w-full object-contain"
                    />

                    {analyzing && (
                      <>
                        {/* AI ANALYSIS SCANNER — starts after Analyze Inspection */}
                        <div
                          className="absolute inset-0 pointer-events-none"
                        >
                          <div
                            className="absolute left-0 right-0 h-20 -translate-y-1/2 bg-gradient-to-b from-transparent via-violet-400/15 to-transparent blur-md"
                            style={{
                              ...scanLineStyle,
                              animation:
                                "proscanScanGlow 2.4s ease-in-out infinite",
                            }}
                          />

                          <div
                            className="absolute left-0 right-0 h-[3px] -translate-y-1/2 bg-violet-300 shadow-[0_0_8px_rgba(196,181,253,1),0_0_22px_rgba(167,139,250,0.95),0_0_45px_rgba(139,92,246,0.75)]"
                            style={scanLineStyle}
                          />

                          <div
                            className="absolute left-0 right-0 h-px bg-white/90 shadow-[0_0_10px_rgba(255,255,255,1)]"
                            style={{
                              ...scanLineStyle,
                              animation:
                                "proscanScanLine 2.4s ease-in-out infinite",
                            }}
                          />

                          <div
                            className="absolute -left-3 -right-3 h-8 -translate-y-1/2 border-y border-violet-300/25"
                            style={{
                              ...scanLineStyle,
                              animation:
                                "proscanScanPulse 1.2s ease-in-out infinite",
                            }}
                          />
                        </div>

                        <div className="absolute left-1/2 top-5 -translate-x-1/2 rounded-full border border-violet-400/30 bg-black/75 px-4 py-2 backdrop-blur-md">
                          <div className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-400 shadow-[0_0_10px_rgba(167,139,250,0.9)]" />
                            <span className="text-[10px] uppercase tracking-[0.22em] text-violet-300">
                              AI ANALYSIS IN PROGRESS
                            </span>
                          </div>
                        </div>
                      </>
                    )}

                    <div className="absolute left-5 top-5 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-black/70 px-3 py-2 backdrop-blur">

                      <CheckCircle2
                        size={15}
                        className="text-emerald-400"
                      />

                      <span className="text-xs text-emerald-300">
                        OpenCV enhanced evidence
                      </span>

                    </div>

                    {/* OPENCV QUALITY */}

                    {opencvQuality && (
                      <div className="absolute right-5 top-5 rounded-xl border border-violet-500/20 bg-black/75 px-4 py-3 backdrop-blur">

                        <p className="text-[9px] uppercase tracking-[0.15em] text-zinc-600">
                          OpenCV Quality
                        </p>

                        <div className="mt-1 flex items-baseline gap-1">

                          <span className="font-mono text-lg font-semibold text-white">
                            {
                              opencvQuality.qualityScore
                            }
                          </span>

                          <span className="text-xs text-zinc-600">
                            /100
                          </span>

                        </div>

                        <p className="mt-1 text-[9px] uppercase tracking-wider text-violet-400">
                          {
                            opencvQuality.overallStatus
                          }
                        </p>

                      </div>
                    )}

                    <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-3">

                      <button
                        onClick={retakePhoto}
                        disabled={
                          analyzing
                        }
                        className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-black/80 px-5 py-3 text-sm text-zinc-200 backdrop-blur transition hover:border-zinc-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <RotateCcw
                          size={16}
                        />

                        Retake
                      </button>

                      <button
                        onClick={
                          analyzeInspection
                        }
                        disabled={
                          analyzing
                        }
                        className="flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-medium text-black shadow-xl transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {analyzing ? (
                          <>
                            <Loader2
                              size={16}
                              className="animate-spin"
                            />

                            Analyzing...
                          </>
                        ) : (
                          <>
                            <ScanLine
                              size={16}
                            />

                            Analyze Inspection
                          </>
                        )}
                      </button>

                    </div>

                  </div>
                )}

              {/* =================================================
                  READY
              ================================================== */}

              {!cameraOpen &&
                !capturedImage && (
                  <div className="flex min-h-[570px] items-center justify-center p-8">

                    <div className="max-w-xl text-center">

                      <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl border border-violet-500/20 bg-violet-500/[0.04]">

                        <ScanLine
                          size={42}
                          strokeWidth={1.5}
                          className="text-violet-300"
                        />

                      </div>

                      <p className="mt-8 text-[11px] font-medium uppercase tracking-[0.25em] text-violet-400">
                        Ready for inspection
                      </p>

                      <h1 className="mt-4 text-2xl font-semibold text-white">
                        Capture the product package
                      </h1>

                      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-zinc-500">
                        Capture the complete package.
                        ProScan will enhance the
                        evidence with OpenCV before
                        AI inspection.
                      </p>

                      <button
                        onClick={openCamera}
                        className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-medium text-black transition hover:bg-zinc-200"
                      >
                        <Camera
                          size={18}
                        />

                        Open Camera
                      </button>

                      {cameraError && (
                        <div className="mx-auto mt-5 max-w-md rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3">

                          <p className="text-xs text-red-400">
                            {cameraError}
                          </p>

                        </div>
                      )}

                    </div>

                  </div>
                )}

            </div>
          </div>

          {/* ==================================================
              RIGHT PANEL
          =================================================== */}

          <div className="space-y-5">

            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6">

              <div className="flex items-center gap-2">

                <ShieldCheck
                  size={15}
                  className="text-violet-400"
                />

                <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-600">
                  Inspection Protocol
                </span>

              </div>

              <h2 className="mt-4 text-xl font-semibold text-white">
                What ProScan checks
              </h2>

              <div className="mt-7 space-y-6">

                <ProtocolItem
                  number="01"
                  title="Mandatory declarations"
                  description="Identify required package information."
                />

                <ProtocolItem
                  number="02"
                  title="Image quality"
                  description="OpenCV detects blur, brightness and contrast issues."
                />

                <ProtocolItem
                  number="03"
                  title="Declaration consistency"
                  description="Compare extracted values against deterministic rules."
                />

                <ProtocolItem
                  number="04"
                  title="Evidence capture"
                  description="Preserve enhanced visual proof for inspector review."
                />

              </div>
            </div>

            <div className="rounded-2xl border border-violet-500/10 bg-violet-500/[0.025] p-6">

              <p className="text-[10px] uppercase tracking-[0.2em] text-violet-400">
                Core Principle
              </p>

              <div className="mt-5 space-y-2 text-xl font-medium leading-8 text-white">

                <p>
                  AI sees.
                </p>

                <p>
                  Rule Engine decides.
                </p>

                <p>
                  Inspector confirms.
                </p>

              </div>

            </div>

            {opencvQuality && (
              <div className="rounded-2xl border border-violet-500/10 bg-violet-500/[0.025] p-5">

                <div className="flex items-center gap-3">

                  <Sparkles
                    size={18}
                    className="text-violet-400"
                  />

                  <div>

                    <p className="text-sm font-medium text-violet-300">
                      OpenCV processing complete
                    </p>

                    <p className="mt-1 text-xs text-zinc-600">
                      Image enhancement and quality
                      analysis completed before AI inspection.
                    </p>

                  </div>

                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">

                  <QualityMini
                    label="Blur"
                    value={
                      opencvQuality.blur
                        ?.status
                    }
                  />

                  <QualityMini
                    label="Light"
                    value={
                      opencvQuality
                        .brightness
                        ?.status
                    }
                  />

                  <QualityMini
                    label="Contrast"
                    value={
                      opencvQuality
                        .contrast
                        ?.status
                    }
                  />

                </div>

              </div>
            )}

            {analysisError && (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-5">

                <div className="flex items-start gap-3">

                  <AlertTriangle
                    size={18}
                    className="mt-0.5 shrink-0 text-red-400"
                  />

                  <div>

                    <p className="text-sm font-medium text-red-300">
                      Inspection failed
                    </p>

                    <p className="mt-1 text-xs leading-5 text-red-400/80">
                      {analysisError}
                    </p>

                  </div>

                </div>

              </div>
            )}

            {analyzing && (
              <div className="rounded-2xl border border-violet-500/20 bg-violet-500/[0.04] p-5">

                <div className="flex items-center gap-3">

                  <Loader2
                    size={18}
                    className="animate-spin text-violet-400"
                  />

                  <div>

                    <p className="text-sm font-medium text-violet-300">
                      Inspection engine running
                    </p>

                    <p className="mt-1 text-xs text-zinc-600">
                      OpenCV → Gemini Vision → Rule Engine → Evidence assessment
                    </p>

                  </div>

                </div>

              </div>
            )}

            {capturedImage &&
              !analyzing &&
              !analysisError && (
                <div className="rounded-2xl border border-emerald-500/10 bg-emerald-500/[0.025] p-5">

                  <div className="flex items-center gap-3">

                    <CheckCircle2
                      size={18}
                      className="text-emerald-400"
                    />

                    <div>

                      <p className="text-sm font-medium text-emerald-300">
                        Enhanced capture ready
                      </p>

                      <p className="mt-1 text-xs text-zinc-600">
                        OpenCV processed the image.
                        Run the inspection engine to continue.
                      </p>

                    </div>

                  </div>

                </div>
              )}

          </div>
        </div>
      )}
      </div>
    </>
  );
}


/* =============================================================
   INSPECTION RESULT
============================================================= */

function InspectionResult({
  inspection,
  onNewInspection,
}) {
  const analysis =
    inspection?.analysis;

  const compliance =
    inspection?.compliance;

  if (!analysis || !compliance) {
    return (
      <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.03] p-8">

        <p className="text-sm text-red-400">
          Inspection returned an incomplete result.
        </p>

        <button
          onClick={onNewInspection}
          className="mt-5 rounded-xl bg-white px-5 py-3 text-sm font-medium text-black"
        >
          New Inspection
        </button>

      </div>
    );
  }

  const status =
    compliance.overallStatus ||
    "REVIEW_REQUIRED";

  const statusLabel =
    String(status).replaceAll(
      "_",
      " "
    );

  const statusClass =
    status === "COMPLIANT"
      ? "border-emerald-500/20 bg-emerald-500/[0.05] text-emerald-300"
      : status ===
        "POTENTIAL_NON_COMPLIANCE"
      ? "border-red-500/20 bg-red-500/[0.05] text-red-300"
      : "border-amber-500/20 bg-amber-500/[0.05] text-amber-300";

  const consistency =
    inspection.productConsistency ||
    compliance.evidence?.productConsistency ||
    "CONSISTENT";

  return (
    <div className="space-y-6">

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6">

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">

          <div>

            <div className="flex items-center gap-2">

              <FileCheck2
                size={17}
                className="text-violet-400"
              />

              <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-600">
                Inspection Result
              </span>

            </div>

            <h1 className="mt-4 text-3xl font-semibold text-white">
              {analysis.productName ||
                "Unknown Product"}
            </h1>

            <div className="mt-2 flex flex-wrap gap-2 text-xs text-zinc-500">

              {analysis.brand && (
                <span>
                  {analysis.brand}
                </span>
              )}

              {analysis.brand &&
                analysis.category && (
                  <span>•</span>
                )}

              {analysis.category && (
                <span>
                  {analysis.category}
                </span>
              )}

            </div>

            <p className="mt-4 font-mono text-[10px] tracking-wider text-zinc-700">
              {inspection.id ||
                inspection.batchId ||
                "INSPECTION"}
            </p>

            {inspection.batchId && (
              <p className="mt-1 font-mono text-[9px] tracking-wider text-zinc-800">
                BATCH: {inspection.batchId}
              </p>
            )}

          </div>

          <div
            className={`rounded-2xl border px-5 py-4 ${statusClass}`}
          >

            <p className="text-[10px] uppercase tracking-[0.2em] opacity-60">
              Overall Status
            </p>

            <p className="mt-2 text-lg font-semibold">
              {statusLabel}
            </p>

            <p className="mt-1 text-xs opacity-60">
              Severity:{" "}
              {compliance.overallSeverity ||
                "medium"}
            </p>

          </div>

        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">

        <MiniProcess
          icon={<Eye size={16} />}
          title="SEE"
          value={`${inspection.imageCount || 1} image${
            inspection.imageCount === 1
              ? ""
              : "s"
          } captured`}
        />

        <MiniProcess
          icon={<Brain size={16} />}
          title="READ"
          value={`${analysis.declarationsFound?.length || 0} declarations detected`}
        />

        <MiniProcess
          icon={<Scale size={16} />}
          title="CHECK"
          value={`${compliance.results?.length || 0} rules evaluated`}
        />

      </div>

      {/* OPENCV RESULT */}

      {inspection.opencvQuality && (
        <div className="rounded-2xl border border-violet-500/15 bg-violet-500/[0.025] p-6">

          <div className="flex items-center gap-3">

            <Sparkles
              size={17}
              className="text-violet-400"
            />

            <div>

              <p className="text-sm font-medium text-zinc-200">
                OpenCV Evidence Quality
              </p>

              <p className="mt-1 text-xs text-zinc-600">
                Camera evidence was processed before AI inspection.
              </p>

            </div>

          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-4">

            <QualityResult
              label="Quality Score"
              value={`${inspection.opencvQuality.qualityScore}/100`}
            />

            <QualityResult
              label="Blur"
              value={
                inspection.opencvQuality.blur
                  ?.status
              }
            />

            <QualityResult
              label="Brightness"
              value={
                inspection.opencvQuality
                  .brightness
                  ?.status
              }
            />

            <QualityResult
              label="Contrast"
              value={
                inspection.opencvQuality
                  .contrast
                  ?.status
              }
            />

          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-4">

        <MetricCard
          label="Compliance Score"
          value={
            compliance.complianceScore ??
            0
          }
          suffix="/100"
          icon={
            <ShieldCheck size={17} />
          }
        />

        <MetricCard
          label="Compliant"
          value={
            compliance.summary
              ?.compliant ?? 0
          }
          icon={
            <CheckCircle2 size={17} />
          }
        />

        <MetricCard
          label="Review Required"
          value={
            compliance.summary
              ?.reviewRequired ?? 0
          }
          icon={
            <AlertTriangle
              size={17}
            />
          }
        />

        <MetricCard
          label="Images"
          value={
            inspection.imageCount ?? 1
          }
          icon={
            <Camera size={17} />
          }
        />

      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60">

          <div className="border-b border-zinc-800 px-6 py-4">

            <p className="text-sm font-medium text-zinc-200">
              Extracted declarations
            </p>

            <p className="mt-1 text-xs text-zinc-600">
              Information observed by the AI vision layer.
            </p>

          </div>

          <div className="grid gap-px bg-zinc-800 sm:grid-cols-2">

            <InfoItem
              label="Product"
              value={analysis.productName}
            />

            <InfoItem
              label="Brand"
              value={analysis.brand}
            />

            <InfoItem
              label="Category"
              value={analysis.category}
            />

            <InfoItem
              label="Manufacturer"
              value={analysis.manufacturer}
            />

            <InfoItem
              label="Packer / Importer"
              value={analysis.packerImporter}
            />

            <InfoItem
              label="MRP"
              value={analysis.mrp}
            />

            <InfoItem
              label="Net Quantity"
              value={analysis.netQuantity}
            />

            <InfoItem
              label="Country of Origin"
              value={analysis.countryOfOrigin}
            />

            <InfoItem
              label="Customer Care"
              value={analysis.customerCare}
            />

            <InfoItem
              label="Date / Batch"
              value={analysis.dateInformation}
            />

          </div>
        </div>

        <div className="space-y-5">

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6">

            <div className="flex items-center gap-2">

              <Search
                size={15}
                className="text-violet-400"
              />

              <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-600">
                Evidence
              </span>

            </div>

            <div className="mt-6 space-y-5">

              <EvidenceRow
                label="Coverage"
                value={
                  compliance.evidence
                    ?.imageCoverage
                }
              />

              <EvidenceRow
                label="Evidence quality"
                value={
                  compliance.evidence
                    ?.evidenceQuality
                }
              />

              <EvidenceRow
                label="Visible panels"
                value={
                  compliance.evidence
                    ?.visiblePanels?.join(
                      ", "
                    )
                }
              />

              <EvidenceRow
                label="Missing from view"
                value={
                  compliance.evidence
                    ?.missingFromView
                    ?.length
                    ? compliance.evidence.missingFromView.join(
                        ", "
                      )
                    : "None"
                }
              />

              <EvidenceRow
                label="Product consistency"
                value={consistency}
              />

            </div>
          </div>

          <div className="rounded-2xl border border-violet-500/10 bg-violet-500/[0.025] p-6">

            <p className="text-[10px] uppercase tracking-[0.2em] text-violet-400">
              AI Observation
            </p>

            <p className="mt-4 text-sm leading-6 text-zinc-400">
              {analysis.visualSummary ||
                "No visual summary returned."}
            </p>

          </div>

        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6">

        <div className="flex items-center justify-between">

          <div>

            <p className="text-sm font-medium text-zinc-200">
              Declarations detected
            </p>

            <p className="mt-1 text-xs text-zinc-600">
              Text and symbols observed across the captured evidence.
            </p>

          </div>

          <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-mono text-[10px] text-zinc-500">
            {analysis.declarationsFound
              ?.length || 0}{" "}
            FOUND
          </span>

        </div>

        <div className="mt-5 flex flex-wrap gap-2">

          {(analysis.declarationsFound ||
            []).map(
              (item, index) => (
                <span
                  key={`${item}-${index}`}
                  className="rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs text-zinc-400"
                >
                  {item}
                </span>
              )
            )}

        </div>
      </div>

      {analysis.observedIssues?.length > 0 && (
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.025]">

          <div className="border-b border-amber-500/10 px-6 py-5">

            <p className="text-sm font-medium text-amber-300">
              AI observations requiring attention
            </p>

            <p className="mt-1 text-xs text-zinc-600">
              These are observations from the vision layer, not final legal conclusions.
            </p>

          </div>

          <div className="divide-y divide-zinc-800">

            {analysis.observedIssues.map(
              (issue, index) => (
                <div
                  key={`${issue.title}-${index}`}
                  className="px-6 py-5"
                >

                  <div className="flex gap-4">

                    <AlertTriangle
                      size={18}
                      className="mt-0.5 shrink-0 text-amber-400"
                    />

                    <div>

                      <p className="text-sm font-medium text-zinc-200">
                        {issue.title}
                      </p>

                      <p className="mt-2 text-xs leading-5 text-zinc-500">
                        {issue.description}
                      </p>

                      {issue.evidence && (
                        <p className="mt-2 text-xs text-zinc-600">
                          Evidence:{" "}
                          {issue.evidence}
                        </p>
                      )}

                    </div>

                  </div>

                </div>
              )
            )}

          </div>
        </div>
      )}

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60">

        <div className="flex flex-col gap-3 border-b border-zinc-800 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <p className="text-sm font-medium text-zinc-200">
              Rule Engine Findings
            </p>

            <p className="mt-1 text-xs text-zinc-600">
              Deterministic compliance assessment from the ProScan rule engine.
            </p>

          </div>

          <span className="font-mono text-[10px] text-zinc-700">
            {compliance.engineVersion ||
              "RULE ENGINE"}
          </span>

        </div>

        <div className="divide-y divide-zinc-800">

          {(compliance.results ||
            []).map((rule) => (
              <RuleRow
                key={rule.ruleId}
                rule={rule}
              />
            ))}

        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 sm:flex-row sm:items-center sm:justify-between">

        <div>

          <p className="text-sm font-medium text-zinc-300">
            Inspector verification required
          </p>

          <p className="mt-1 text-xs text-zinc-600">
            AI observations support the inspection. Final enforcement action remains with the inspector.
          </p>

        </div>

        <button
          onClick={onNewInspection}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-zinc-200"
        >
          <RotateCcw
            size={16}
          />

          New Inspection
        </button>

      </div>

    </div>
  );
}


/* =============================================================
   SMALL COMPONENTS
============================================================= */

function MiniProcess({
  icon,
  title,
  value,
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">

      <div className="flex items-center gap-2 text-violet-400">
        {icon}

        <span className="text-[10px] font-medium uppercase tracking-[0.18em]">
          {title}
        </span>
      </div>

      <p className="mt-4 text-sm text-zinc-300">
        {value}
      </p>

    </div>
  );
}


function MetricCard({
  label,
  value,
  suffix,
  icon,
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">

      <div className="flex items-center justify-between">

        <span className="text-[10px] uppercase tracking-[0.18em] text-zinc-600">
          {label}
        </span>

        <span className="text-violet-400">
          {icon}
        </span>

      </div>

      <div className="mt-4 flex items-baseline gap-1">

        <span className="text-3xl font-semibold text-white">
          {value}
        </span>

        {suffix && (
          <span className="text-sm text-zinc-600">
            {suffix}
          </span>
        )}

      </div>
    </div>
  );
}


function InfoItem({
  label,
  value,
}) {
  return (
    <div className="bg-zinc-950 p-4">

      <p className="text-[10px] uppercase tracking-[0.15em] text-zinc-700">
        {label}
      </p>

      <p className="mt-2 break-words text-sm leading-5 text-zinc-300">
        {value || "Not observed"}
      </p>

    </div>
  );
}


function EvidenceRow({
  label,
  value,
}) {
  const displayValue =
    String(value || "unknown")
      .replaceAll("_", " ");

  return (
    <div>

      <p className="text-[10px] uppercase tracking-[0.15em] text-zinc-700">
        {label}
      </p>

      <p className="mt-1 text-sm capitalize text-zinc-300">
        {displayValue}
      </p>

    </div>
  );
}


function RuleRow({ rule }) {
  const isCompliant =
    rule.status === "COMPLIANT";

  const isPotential =
    rule.status ===
    "POTENTIAL_NON_COMPLIANCE";

  const iconClass =
    isCompliant
      ? "text-emerald-400"
      : isPotential
      ? "text-red-400"
      : "text-amber-400";

  const Icon =
    isCompliant
      ? CheckCircle2
      : AlertTriangle;

  return (
    <div className="px-6 py-5">

      <div className="flex items-start gap-4">

        <Icon
          size={18}
          className={`mt-0.5 shrink-0 ${iconClass}`}
        />

        <div className="min-w-0 flex-1">

          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">

            <div>

              <p className="text-sm font-medium text-zinc-200">
                {rule.ruleName}
              </p>

              <p className="mt-1 font-mono text-[9px] tracking-wider text-zinc-700">
                {rule.ruleId}
              </p>

            </div>

            <span
              className={`w-fit rounded-lg border px-2.5 py-1 text-[9px] uppercase tracking-wider ${
                isCompliant
                  ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-400"
                  : isPotential
                  ? "border-red-500/20 bg-red-500/5 text-red-400"
                  : "border-amber-500/20 bg-amber-500/5 text-amber-400"
              }`}
            >
              {String(
                rule.status || ""
              ).replaceAll(
                "_",
                " "
              )}
            </span>

          </div>

          <p className="mt-3 text-xs leading-5 text-zinc-500">
            {rule.message}
          </p>

          {rule.evidence && (
            <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-2">

              <p className="text-[9px] uppercase tracking-wider text-zinc-700">
                Evidence
              </p>

              <p className="mt-1 text-xs leading-5 text-zinc-400">
                {rule.evidence}
              </p>

            </div>
          )}

          {rule.inspectorAction && (
            <div className="mt-3 rounded-lg border border-amber-500/10 bg-amber-500/[0.025] px-3 py-2">

              <p className="text-[9px] uppercase tracking-wider text-amber-500/60">
                Inspector Action
              </p>

              <p className="mt-1 text-xs leading-5 text-amber-300/70">
                {rule.inspectorAction}
              </p>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}


function Step({
  number,
  title,
  description,
  active,
  complete,
}) {
  return (
    <div
      className={`rounded-xl border p-3 ${
        active
          ? "border-violet-500/30 bg-violet-500/[0.04]"
          : complete
          ? "border-emerald-500/10 bg-emerald-500/[0.02]"
          : "border-transparent bg-transparent"
      }`}
    >

      <div className="flex items-center gap-3">

        <span
          className={`flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-[10px] ${
            active
              ? "border-violet-500/30 text-violet-400"
              : complete
              ? "border-emerald-500/20 text-emerald-400"
              : "border-zinc-800 text-zinc-700"
          }`}
        >
          {complete ? (
            <CheckCircle2
              size={14}
            />
          ) : (
            number
          )}
        </span>

        <div>

          <p
            className={`text-[11px] font-medium ${
              active
                ? "text-zinc-200"
                : complete
                ? "text-emerald-300"
                : "text-zinc-500"
            }`}
          >
            {title}
          </p>

          <p className="mt-0.5 text-[9px] text-zinc-700">
            {description}
          </p>

        </div>

      </div>
    </div>
  );
}


function ProtocolItem({
  number,
  title,
  description,
}) {
  return (
    <div className="flex gap-4">

      <span className="font-mono text-[10px] text-zinc-700">
        {number}
      </span>

      <div>

        <p className="text-sm font-medium text-zinc-300">
          {title}
        </p>

        <p className="mt-1 text-xs leading-5 text-zinc-600">
          {description}
        </p>

      </div>

    </div>
  );
}


function QualityMini({
  label,
  value,
}) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3">

      <p className="text-[9px] uppercase tracking-wider text-zinc-700">
        {label}
      </p>

      <p className="mt-1 text-[10px] font-medium text-zinc-300">
        {String(
          value || "UNKNOWN"
        ).replaceAll("_", " ")}
      </p>

    </div>
  );
}


function QualityResult({
  label,
  value,
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">

      <p className="text-[9px] uppercase tracking-wider text-zinc-700">
        {label}
      </p>

      <p className="mt-2 text-sm font-medium text-zinc-200">
        {String(
          value || "UNKNOWN"
        ).replaceAll("_", " ")}
      </p>

    </div>
  );
}