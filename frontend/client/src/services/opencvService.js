import { loadOpenCV } from "@opencvjs/web";

let cvPromise = null;

function getOpenCV() {
  if (!cvPromise) {
    cvPromise = loadOpenCV();
  }

  return cvPromise;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onloadend = () => {
      resolve(reader.result);
    };

    reader.onerror = reject;

    reader.readAsDataURL(blob);
  });
}

/* ============================================================
   IMAGE QUALITY ANALYSIS
   ============================================================ */

export async function analyzeImageQuality(file) {
  const cv = await getOpenCV();

  const bitmap = await createImageBitmap(file);

  const canvas = document.createElement("canvas");

  canvas.width = bitmap.width;
  canvas.height = bitmap.height;

  const context = canvas.getContext("2d", {
    willReadFrequently: true,
  });

  if (!context) {
    bitmap.close();

    throw new Error(
      "Unable to create image processing context."
    );
  }

  context.drawImage(
    bitmap,
    0,
    0,
    bitmap.width,
    bitmap.height
  );

  const imageData = context.getImageData(
    0,
    0,
    canvas.width,
    canvas.height
  );

  const src = cv.matFromImageData(
    imageData
  );

  let gray = null;
  let laplacian = null;
  let mean = null;
  let stddev = null;

  try {
    /* --------------------------------------------------------
       GRAYSCALE
       -------------------------------------------------------- */

    gray = new cv.Mat();

    cv.cvtColor(
      src,
      gray,
      cv.COLOR_RGBA2GRAY
    );

    /* --------------------------------------------------------
       BLUR DETECTION
       Laplacian variance
       -------------------------------------------------------- */

    laplacian = new cv.Mat();

    cv.Laplacian(
      gray,
      laplacian,
      cv.CV_64F
    );

    mean = new cv.Mat();
    stddev = new cv.Mat();

    cv.meanStdDev(
      laplacian,
      mean,
      stddev
    );

    const standardDeviation =
      Number(
        stddev.doubleAt(0, 0)
      ) || 0;

    const variance =
      standardDeviation *
      standardDeviation;

    let blurStatus = "GOOD";

    if (variance < 80) {
      blurStatus = "POOR";
    } else if (variance < 180) {
      blurStatus = "MODERATE";
    }

    /* --------------------------------------------------------
       BRIGHTNESS
       -------------------------------------------------------- */

    const brightnessMean =
      cv.mean(gray)[0];

    let brightnessStatus = "GOOD";

    if (brightnessMean < 55) {
      brightnessStatus = "TOO_DARK";
    } else if (brightnessMean > 220) {
      brightnessStatus = "TOO_BRIGHT";
    }

    /* --------------------------------------------------------
       CONTRAST
       -------------------------------------------------------- */

    cv.meanStdDev(
      gray,
      mean,
      stddev
    );

    const contrastValue =
      Number(
        stddev.doubleAt(0, 0)
      ) || 0;

    let contrastStatus = "GOOD";

    if (contrastValue < 25) {
      contrastStatus = "LOW";
    }

    /* --------------------------------------------------------
       QUALITY SCORE
       -------------------------------------------------------- */

    let qualityScore = 100;

    if (blurStatus === "POOR") {
      qualityScore -= 40;
    } else if (
      blurStatus === "MODERATE"
    ) {
      qualityScore -= 20;
    }

    if (
      brightnessStatus ===
      "TOO_DARK"
    ) {
      qualityScore -= 20;
    }

    if (
      brightnessStatus ===
      "TOO_BRIGHT"
    ) {
      qualityScore -= 20;
    }

    if (
      contrastStatus === "LOW"
    ) {
      qualityScore -= 15;
    }

    qualityScore = clamp(
      Math.round(qualityScore),
      0,
      100
    );

    let overallStatus = "GOOD";

    if (qualityScore < 50) {
      overallStatus = "POOR";
    } else if (
      qualityScore < 75
    ) {
      overallStatus = "MODERATE";
    }

    /* --------------------------------------------------------
       RECOMMENDATIONS
       -------------------------------------------------------- */

    const recommendations = [];

    if (blurStatus === "POOR") {
      recommendations.push(
        "Hold the camera steady and move slightly closer."
      );
    }

    if (
      brightnessStatus ===
      "TOO_DARK"
    ) {
      recommendations.push(
        "Increase lighting or move to a brighter area."
      );
    }

    if (
      brightnessStatus ===
      "TOO_BRIGHT"
    ) {
      recommendations.push(
        "Reduce glare or change the camera angle."
      );
    }

    if (
      contrastStatus === "LOW"
    ) {
      recommendations.push(
        "Capture the label closer with clearer text contrast."
      );
    }

    return {
      qualityScore,

      overallStatus,

      resolution: {
        width: bitmap.width,
        height: bitmap.height,
      },

      blur: {
        variance: Math.round(
          variance
        ),
        status: blurStatus,
      },

      brightness: {
        value: Math.round(
          brightnessMean
        ),
        status: brightnessStatus,
      },

      contrast: {
        value: Math.round(
          contrastValue
        ),
        status: contrastStatus,
      },

      recommendations,
    };
  } finally {
    src.delete();

    if (gray) {
      gray.delete();
    }

    if (laplacian) {
      laplacian.delete();
    }

    if (mean) {
      mean.delete();
    }

    if (stddev) {
      stddev.delete();
    }

    bitmap.close();
  }
}

/* ============================================================
   IMAGE ENHANCEMENT
   ============================================================ */

/*
 * Enhances the captured package image while preserving color.
 *
 * Pipeline:
 *
 * Original camera frame
 *        ↓
 * Light Gaussian denoise
 *        ↓
 * Unsharp masking
 *        ↓
 * Contrast adjustment
 *        ↓
 * Enhanced JPEG
 *
 * IMPORTANT:
 * This does NOT invent missing details.
 * It improves edges, contrast and mild noise.
 */

export async function enhanceInspectionImage(
  file
) {
  const cv = await getOpenCV();

  const bitmap =
    await createImageBitmap(file);

  const canvas =
    document.createElement(
      "canvas"
    );

  /*
   * KEEP ORIGINAL CAMERA RESOLUTION.
   */

  canvas.width =
    bitmap.width;

  canvas.height =
    bitmap.height;

  const context =
    canvas.getContext("2d", {
      willReadFrequently: true,
    });

  if (!context) {
    bitmap.close();

    throw new Error(
      "Unable to create enhancement context."
    );
  }

  context.drawImage(
    bitmap,
    0,
    0,
    bitmap.width,
    bitmap.height
  );

  const imageData =
    context.getImageData(
      0,
      0,
      canvas.width,
      canvas.height
    );

  const src =
    cv.matFromImageData(
      imageData
    );

  let blurred = null;
  let enhanced = null;

  try {
    /* --------------------------------------------------------
       LIGHT DENOISING
       -------------------------------------------------------- */

    blurred =
      new cv.Mat();

    cv.GaussianBlur(
      src,
      blurred,
      new cv.Size(
        0,
        0
      ),
      1.0,
      1.0,
      cv.BORDER_DEFAULT
    );

    /* --------------------------------------------------------
       UNSHARP MASK
       -------------------------------------------------------- */

    enhanced =
      new cv.Mat();

    cv.addWeighted(
      src,
      1.35,
      blurred,
      -0.35,
      0,
      enhanced
    );

    /* --------------------------------------------------------
       CONTRAST
       --------------------------------------------------------

       Keep the RGBA image so package
       colors remain visible.
       -------------------------------------------------------- */

    enhanced.convertTo(
      enhanced,
      -1,
      1.08,
      -8
    );

    /* --------------------------------------------------------
       WRITE RESULT BACK TO CANVAS
       -------------------------------------------------------- */

    cv.imshow(
      canvas,
      enhanced
    );

    /* --------------------------------------------------------
       CONVERT TO JPEG
       -------------------------------------------------------- */

    const blob =
      await new Promise(
        (resolve, reject) => {
          canvas.toBlob(
            (result) => {
              if (!result) {
                reject(
                  new Error(
                    "Unable to create enhanced image."
                  )
                );

                return;
              }

              resolve(result);
            },
            "image/jpeg",
            0.95
          );
        }
      );

    const preview =
      await blobToDataUrl(
        blob
      );

    return {
      blob,

      preview,

      resolution: {
        width: bitmap.width,
        height: bitmap.height,
      },
    };
  } finally {
    src.delete();

    if (blurred) {
      blurred.delete();
    }

    if (enhanced) {
      enhanced.delete();
    }

    bitmap.close();
  }
}