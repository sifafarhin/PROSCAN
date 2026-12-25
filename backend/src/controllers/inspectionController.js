import Inspection from "../models/Inspection.js";

import { analyzePackageImage } from "../services/ai/geminiService.js";

import { evaluateCompliance } from "../services/rules/ruleEngine.js";

import {
  broadcastMobileInspection,
} from "../services/mobileEventService.js";


// ============================================================
// NORMALIZE INSPECTION
// ============================================================

function normalizeInspection(inspection) {
  if (!inspection) {
    return null;
  }

  const obj =
    typeof inspection.toObject === "function"
      ? inspection.toObject()
      : inspection;

  return {
    ...obj,

    id:
      obj.inspectionId ||
      obj._id?.toString() ||
      null,

    inspectionId:
      obj.inspectionId ||
      null,

    _id:
      obj._id?.toString() ||
      null,

    databaseId:
      obj._id?.toString() ||
      null,

    items:
      Array.isArray(obj.items)
        ? obj.items
        : [],

    summary:
      obj.summary &&
      typeof obj.summary === "object"
        ? obj.summary
        : {},

    source:
      obj.source || "desktop",

    imageCount:
      typeof obj.imageCount === "number"
        ? obj.imageCount
        : 0,

    createdAt:
      obj.createdAt || null,

    persisted: true,
  };
}


// ============================================================
// BATCH SUMMARY
// ============================================================

function buildBatchSummary(items) {
  const safeItems =
    Array.isArray(items)
      ? items
      : [];

  const compliances =
    safeItems
      .map(
        (item) =>
          item?.compliance
      )
      .filter(Boolean);

  const totalItems =
    safeItems.length;

  const compliant =
    compliances.filter(
      (compliance) =>
        compliance.overallStatus ===
        "COMPLIANT"
    ).length;

  const reviewRequired =
    compliances.filter(
      (compliance) =>
        compliance.overallStatus ===
        "REVIEW_REQUIRED"
    ).length;

  const potentialNonCompliance =
    compliances.filter(
      (compliance) =>
        compliance.overallStatus ===
        "POTENTIAL_NON_COMPLIANCE"
    ).length;

  const notAssessable =
    compliances.filter(
      (compliance) =>
        compliance.overallStatus ===
        "NOT_ASSESSABLE"
    ).length;

  const scores =
    compliances
      .map(
        (compliance) =>
          Number(
            compliance.complianceScore
          )
      )
      .filter(
        (score) =>
          Number.isFinite(score)
      );

  const averageScore =
    scores.length > 0
      ? Math.round(
          scores.reduce(
            (sum, score) =>
              sum + score,
            0
          ) /
            scores.length
        )
      : 0;

  const totalRules =
    compliances.reduce(
      (total, compliance) =>
        total +
        (
          Array.isArray(
            compliance.results
          )
            ? compliance.results
            : []
        ).length,
      0
    );

  const totalFindings =
    compliances.reduce(
      (total, compliance) =>
        total +
        (
          Array.isArray(
            compliance.results
          )
            ? compliance.results
            : []
        ).filter(
          (rule) =>
            rule.status !==
            "COMPLIANT"
        ).length,
      0
    );

  return {
    totalItems,

    compliant,

    reviewRequired,

    potentialNonCompliance,

    notAssessable,

    averageScore,

    totalRules,

    totalFindings,
  };
}


// ============================================================
// PRODUCT CONSISTENCY
// ============================================================

function determineProductConsistency(items) {
  if (
    !Array.isArray(items) ||
    items.length <= 1
  ) {
    return "CONSISTENT";
  }

  const analyses =
    items
      .map(
        (item) =>
          item?.analysis
      )
      .filter(Boolean);

  if (analyses.length <= 1) {
    return "CONSISTENT";
  }

  const first =
    analyses[0];

  const firstProduct =
    String(
      first.productName || ""
    )
      .trim()
      .toLowerCase();

  const firstBrand =
    String(
      first.brand || ""
    )
      .trim()
      .toLowerCase();

  for (
    const analysis of analyses
  ) {
    const productName =
      String(
        analysis.productName || ""
      )
        .trim()
        .toLowerCase();

    const brand =
      String(
        analysis.brand || ""
      )
        .trim()
        .toLowerCase();

    if (
      firstProduct &&
      productName &&
      firstProduct !== productName
    ) {
      return "INCONSISTENT";
    }

    if (
      firstBrand &&
      brand &&
      firstBrand !== brand
    ) {
      return "INCONSISTENT";
    }
  }

  return "CONSISTENT";
}


// ============================================================
// POST /api/inspections/analyze
//
// THIS IS THE IMPORTANT PART.
//
// Frontend sends:
//
// multipart/form-data
// images -> uploaded files
//
// Then:
//
// image
//   ↓
// Gemini Vision
//   ↓
// analysis
//   ↓
// Rule Engine
//   ↓
// compliance
//   ↓
// MongoDB
//   ↓
// frontend
// ============================================================

export async function analyzeInspection(
  req,
  res
) {
  try {
    console.log("");
    console.log(
      "======================================"
    );
    console.log(
      "       PROSCAN INSPECTION ENGINE"
    );
    console.log(
      "======================================"
    );


    // ========================================================
    // UPLOADED FILES
    // ========================================================

    const files =
      Array.isArray(req.files)
        ? req.files
        : [];

    console.log(
      "Uploaded images:",
      files.length
    );


    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message:
          "No inspection images were uploaded.",
      });
    }


    // ========================================================
    // REQUEST INFORMATION
    // ========================================================

    const source =
      req.body?.source === "mobile"
        ? "mobile"
        : "desktop";

    const sessionId =
      req.body?.sessionId ||
      null;

    const inspectionId =
      req.body?.inspectionId ||
      req.body?.batchId ||
      `PS-${Date.now()}`;


    console.log(
      "Inspection ID:",
      inspectionId
    );

    console.log(
      "Source:",
      source
    );


    // ========================================================
    // PROCESS EACH IMAGE
    // ========================================================

    const items = [];


    for (
      let index = 0;
      index < files.length;
      index++
    ) {
      const file =
        files[index];


      console.log("");
      console.log(
        "--------------------------------------"
      );

      console.log(
        `IMAGE ${index + 1}/${files.length}`
      );

      console.log(
        "Filename:",
        file.filename
      );

      console.log(
        "Original:",
        file.originalname
      );

      console.log(
        "MIME:",
        file.mimetype
      );

      console.log(
        "Size:",
        file.size
      );


      // ======================================================
      // GEMINI VISION
      // ======================================================

      console.log(
        "STEP 1: GEMINI VISION"
      );


      const analysis =
        await analyzePackageImage(
          file.path,
          file.mimetype
        );


      if (
        !analysis ||
        typeof analysis !== "object"
      ) {
        throw new Error(
          `Gemini returned an invalid analysis for image ${index + 1}.`
        );
      }


      console.log(
        "Gemini analysis received."
      );

      console.log(
        "Product:",
        analysis.productName ||
          "Not visible"
      );

      console.log(
        "Brand:",
        analysis.brand ||
          "Not visible"
      );

      console.log(
        "MRP:",
        analysis.mrp ||
          "Not visible"
      );

      console.log(
        "Net quantity:",
        analysis.netQuantity ||
          "Not visible"
      );


      // ======================================================
      // RULE ENGINE
      // ======================================================

      console.log(
        "STEP 2: RULE ENGINE"
      );


      const compliance =
        evaluateCompliance(
          analysis
        );


      if (
        !compliance ||
        typeof compliance !== "object"
      ) {
        throw new Error(
          `Rule Engine returned an invalid result for image ${index + 1}.`
        );
      }


      console.log(
        "Rule Engine completed."
      );

      console.log(
        "Overall status:",
        compliance.overallStatus
      );

      console.log(
        "Overall severity:",
        compliance.overallSeverity
      );

      console.log(
        "Compliance score:",
        `${compliance.complianceScore}%`
      );


      // ======================================================
      // STRUCTURED ITEM
      // ======================================================

      const item = {
        itemId:
          `ITEM-${index + 1}`,

        imageIndex:
          index + 1,

        image: {
          originalName:
            file.originalname,

          filename:
            file.filename,

          mimeType:
            file.mimetype,

          size:
            file.size,

          path:
            file.path,
        },

        // FULL GEMINI RESULT
        analysis,

        // FULL RULE ENGINE RESULT
        compliance,

        // Compatibility fields
        // for existing Reports / Analytics
        manufacturer:
          analysis.manufacturer ||
          "",

        brand:
          analysis.brand ||
          "",

        productName:
          analysis.productName ||
          "",

        mrp:
          analysis.mrp ||
          "",

        netQuantity:
          analysis.netQuantity ||
          "",

        countryOfOrigin:
          analysis.countryOfOrigin ||
          "",

        analyzedAt:
          new Date().toISOString(),
      };


      items.push(item);


      console.log(
        `Image ${index + 1} complete.`
      );
    }


    // ========================================================
    // CONSISTENCY
    // ========================================================

    const productConsistency =
      determineProductConsistency(
        items
      );


    for (
      const item of items
    ) {
      item.productConsistency =
        productConsistency;


      if (
        item.compliance?.evidence
      ) {
        item.compliance.evidence = {
          ...item.compliance.evidence,

          productConsistency,
        };
      }
    }


    // ========================================================
    // BATCH SUMMARY
    // ========================================================

    const summary =
      buildBatchSummary(
        items
      );


    console.log("");
    console.log(
      "======================================"
    );

    console.log(
      "PROSCAN BATCH SUMMARY"
    );

    console.log(
      "Items:",
      summary.totalItems
    );

    console.log(
      "Compliant:",
      summary.compliant
    );

    console.log(
      "Review required:",
      summary.reviewRequired
    );

    console.log(
      "Potential non-compliance:",
      summary.potentialNonCompliance
    );

    console.log(
      "Not assessable:",
      summary.notAssessable
    );

    console.log(
      "Average score:",
      `${summary.averageScore}%`
    );

    console.log(
      "Total rules:",
      summary.totalRules
    );

    console.log(
      "Total findings:",
      summary.totalFindings
    );

    console.log(
      "======================================"
    );


    // ========================================================
    // SAVE COMPLETE RESULT TO MONGODB
    // ========================================================

    console.log(
      "Saving FULL inspection result to MongoDB..."
    );


    const inspection =
      await Inspection.findOneAndUpdate(
        {
          inspectionId,
        },

        {
          $set: {
            inspectionId,

            sessionId,

            source,

            imageCount:
              files.length,

            items,

            summary,

            createdAt:
              new Date(),
          },
        },

        {
          returnDocument:
            "after",

          upsert: true,

          setDefaultsOnInsert:
            true,
        }
      );


    const normalized =
      normalizeInspection(
        inspection
      );


    // ========================================================
    // SAFETY CHECK
    // ========================================================

    const firstItem =
      normalized?.items?.[0];


    if (
      !firstItem?.analysis ||
      !firstItem?.compliance
    ) {
      console.error(
        "[ProScan] CRITICAL: analysis/compliance missing after persistence."
      );

      return res.status(500).json({
        success: false,

        message:
          "Inspection was saved but the structured analysis result is incomplete.",
      });
    }


    // ========================================================
    // MOBILE LIVE BROADCAST
    // ========================================================

    if (
      source === "mobile"
    ) {
      console.log(
        "Broadcasting mobile inspection..."
      );

      broadcastMobileInspection({
        type:
          "MOBILE_INSPECTION",

        inspection:
          normalized,
      });
    }


    // ========================================================
    // FINAL RESPONSE
    // ========================================================

    console.log("");
    console.log(
      "======================================"
    );

    console.log(
      "PROSCAN INSPECTION COMPLETE"
    );

    console.log(
      "Inspection ID:",
      normalized.inspectionId
    );

    console.log(
      "Items:",
      normalized.items.length
    );

    console.log(
      "Product:",
      firstItem.analysis.productName
    );

    console.log(
      "Status:",
      firstItem.compliance.overallStatus
    );

    console.log(
      "Score:",
      `${firstItem.compliance.complianceScore}%`
    );

    console.log(
      "Persisted:",
      normalized.persisted
    );

    console.log(
      "======================================"
    );

    console.log("");


    return res.status(200).json({
      success: true,

      message:
        "Inspection analyzed and saved successfully.",

      inspection:
        normalized,
    });


  } catch (error) {

    console.error("");
    console.error(
      "======================================"
    );

    console.error(
      "PROSCAN INSPECTION ERROR"
    );

    console.error(
      error
    );

    console.error(
      "======================================"
    );

    console.error("");


    return res.status(500).json({
      success: false,

      message:
        error?.message ||
        "Inspection analysis failed.",

      error:
        process.env.NODE_ENV ===
        "development"
          ? error?.stack
          : undefined,
    });
  }
}


// ============================================================
// GET ALL INSPECTIONS
// ============================================================

export async function getInspections(
  req,
  res
) {
  try {
    const inspections =
      await Inspection.find({})
        .sort({
          createdAt: -1,
        })
        .lean();


    const normalized =
      inspections.map(
        normalizeInspection
      );


    return res.status(200).json({
      success: true,

      count:
        normalized.length,

      inspections:
        normalized,
    });

  } catch (error) {

    console.error(
      "[Inspection Controller] getInspections error:",
      error
    );

    return res.status(500).json({
      success: false,

      message:
        "Failed to fetch inspections",

      error:
        error.message,
    });
  }
}


// ============================================================
// GET SINGLE INSPECTION
// ============================================================

export async function getInspectionById(
  req,
  res
) {
  try {
    const { id } =
      req.params;


    const inspection =
      await Inspection.findOne({
        $or: [
          {
            inspectionId:
              id,
          },

          ...(id.match(
            /^[0-9a-fA-F]{24}$/
          )
            ? [
                {
                  _id: id,
                },
              ]
            : []),
        ],
      }).lean();


    if (!inspection) {
      return res.status(404).json({
        success: false,

        message:
          "Inspection not found",
      });
    }


    return res.status(200).json({
      success: true,

      inspection:
        normalizeInspection(
          inspection
        ),
    });

  } catch (error) {

    console.error(
      "[Inspection Controller] getInspectionById error:",
      error
    );

    return res.status(500).json({
      success: false,

      message:
        "Failed to fetch inspection",

      error:
        error.message,
    });
  }
}


// ============================================================
// GET INSPECTION STATS
// ============================================================

export async function getInspectionStats(
  req,
  res
) {
  try {
    const inspections =
      await Inspection.find({})
        .sort({
          createdAt: -1,
        })
        .lean();


    let totalInspections =
      inspections.length;

    let totalViolations = 0;

    let compliantInspections =
      0;

    let reviewRequired = 0;


    const manufacturerMap =
      new Map();


    for (
      const inspection
      of inspections
    ) {
      const items =
        Array.isArray(
          inspection.items
        )
          ? inspection.items
          : [];


      let hasViolation =
        false;

      let needsReview =
        false;

      let isCompliant =
        false;


      for (
        const item of items
      ) {
        const compliance =
          item?.compliance ||
          {};


        const results =
          Array.isArray(
            compliance.results
          )
            ? compliance.results
            : [];


        const findings =
          results.filter(
            (rule) =>
              rule.status !==
              "COMPLIANT"
          );


        totalViolations +=
          findings.length;


        if (
          findings.length > 0
        ) {
          hasViolation =
            true;
        }


        const status =
          String(
            compliance.overallStatus ||
            ""
          ).toUpperCase();


        if (
          status ===
          "REVIEW_REQUIRED"
        ) {
          needsReview =
            true;
        }


        if (
          status ===
          "POTENTIAL_NON_COMPLIANCE"
        ) {
          needsReview =
            true;
        }


        if (
          status ===
          "COMPLIANT"
        ) {
          isCompliant =
            true;
        }


        // ------------------------------------------------------
        // MANUFACTURER
        // ------------------------------------------------------

        const manufacturer =
          item?.analysis
            ?.manufacturer ||
          item?.manufacturer ||
          item?.analysis
            ?.brand ||
          item?.brand ||
          "Unknown Manufacturer";


        const manufacturerName =
          String(
            manufacturer
          ).trim() ||
          "Unknown Manufacturer";


        if (
          !manufacturerMap.has(
            manufacturerName
          )
        ) {
          manufacturerMap.set(
            manufacturerName,
            {
              manufacturer:
                manufacturerName,

              inspections: 0,

              violations: 0,

              scores: [],
            }
          );
        }


        const manufacturerData =
          manufacturerMap.get(
            manufacturerName
          );


        manufacturerData.inspections +=
          1;

        manufacturerData.violations +=
          findings.length;


        const score =
          Number(
            compliance.complianceScore
          );


        if (
          Number.isFinite(score)
        ) {
          manufacturerData.scores.push(
            score
          );
        }
      }


      if (
        isCompliant &&
        !hasViolation
      ) {
        compliantInspections +=
          1;
      }


      if (
        needsReview ||
        hasViolation
      ) {
        reviewRequired +=
          1;
      }
    }


    const complianceRate =
      totalInspections > 0
        ? Number(
            (
              (
                compliantInspections /
                totalInspections
              ) * 100
            ).toFixed(1)
          )
        : 0;


    const repeatViolations =
      Array.from(
        manufacturerMap.values()
      ).filter(
        (manufacturer) =>
          manufacturer.violations >=
          2
      ).length;


    const manufacturers =
      Array.from(
        manufacturerMap.values()
      ).map(
        (manufacturer) => {

          const averageScore =
            manufacturer.scores
              .length > 0
              ? manufacturer.scores.reduce(
                  (
                    sum,
                    value
                  ) =>
                    sum + value,
                  0
                ) /
                manufacturer.scores.length
              : null;


          let risk =
            "LOW";


          if (
            manufacturer.violations >=
              5 ||
            (
              manufacturer.inspections >=
                3 &&
              manufacturer.violations >=
                3
            ) ||
            (
              averageScore !==
                null &&
              averageScore < 60
            )
          ) {
            risk =
              "HIGH";

          } else if (
            manufacturer.violations >=
              2 ||
            (
              averageScore !==
                null &&
              averageScore < 85
            )
          ) {
            risk =
              "MEDIUM";
          }


          return {
            manufacturer:
              manufacturer.manufacturer,

            inspections:
              manufacturer.inspections,

            violations:
              manufacturer.violations,

            averageScore:
              averageScore !== null
                ? Number(
                    averageScore.toFixed(
                      1
                    )
                  )
                : null,

            risk,
          };
        }
      );


    return res.status(200).json({
      success: true,

      stats: {
        totalInspections,

        totalViolations,

        complianceRate,

        repeatViolations,

        reviewRequired,
      },

      manufacturers,
    });

  } catch (error) {

    console.error(
      "[Inspection Controller] getInspectionStats error:",
      error
    );

    return res.status(500).json({
      success: false,

      message:
        "Failed to calculate inspection statistics",

      error:
        error.message,
    });
  }
}


// ============================================================
// GET MANUFACTURERS
// ============================================================

export async function getManufacturers(
  req,
  res
) {
  try {
    const inspections =
      await Inspection.find({})
        .sort({
          createdAt: -1,
        })
        .lean();


    const manufacturerMap =
      new Map();


    for (
      const inspection
      of inspections
    ) {
      const items =
        Array.isArray(
          inspection.items
        )
          ? inspection.items
          : [];


      for (
        const item of items
      ) {
        const manufacturer =
          item?.analysis
            ?.manufacturer ||
          item?.manufacturer ||
          item?.analysis
            ?.brand ||
          item?.brand ||
          "Unknown Manufacturer";


        const name =
          String(
            manufacturer
          ).trim() ||
          "Unknown Manufacturer";


        if (
          !manufacturerMap.has(
            name
          )
        ) {
          manufacturerMap.set(
            name,
            {
              manufacturer:
                name,

              inspections: 0,

              violations: 0,

              scores: [],

              lastInspection:
                inspection.createdAt,
            }
          );
        }


        const data =
          manufacturerMap.get(
            name
          );


        data.inspections +=
          1;


        const compliance =
          item?.compliance ||
          {};


        const results =
          Array.isArray(
            compliance.results
          )
            ? compliance.results
            : [];


        const findings =
          results.filter(
            (rule) =>
              rule.status !==
              "COMPLIANT"
          );


        data.violations +=
          findings.length;


        const score =
          Number(
            compliance.complianceScore
          );


        if (
          Number.isFinite(score)
        ) {
          data.scores.push(
            score
          );
        }


        if (
          !data.lastInspection ||
          new Date(
            inspection.createdAt
          ) >
            new Date(
              data.lastInspection
            )
        ) {
          data.lastInspection =
            inspection.createdAt;
        }
      }
    }


    const manufacturers =
      Array.from(
        manufacturerMap.values()
      ).map(
        (manufacturer) => {

          const averageScore =
            manufacturer.scores
              .length > 0
              ? manufacturer.scores.reduce(
                  (
                    sum,
                    value
                  ) =>
                    sum + value,
                  0
                ) /
                manufacturer.scores.length
              : null;


          let risk =
            "LOW";


          if (
            manufacturer.violations >=
              5 ||
            (
              manufacturer.inspections >=
                3 &&
              manufacturer.violations >=
                3
            ) ||
            (
              averageScore !==
                null &&
              averageScore < 60
            )
          ) {
            risk =
              "HIGH";

          } else if (
            manufacturer.violations >=
              2 ||
            (
              averageScore !==
                null &&
              averageScore < 85
            )
          ) {
            risk =
              "MEDIUM";
          }


          return {
            manufacturer:
              manufacturer.manufacturer,

            inspections:
              manufacturer.inspections,

            violations:
              manufacturer.violations,

            complianceRate:
              averageScore !== null
                ? Number(
                    averageScore.toFixed(
                      1
                    )
                  )
                : null,

            risk,

            lastInspection:
              manufacturer.lastInspection,
          };
        }
      );


    manufacturers.sort(
      (
        a,
        b
      ) =>
        b.violations -
        a.violations
    );


    return res.status(200).json({
      success: true,

      count:
        manufacturers.length,

      manufacturers,
    });

  } catch (error) {

    console.error(
      "[Inspection Controller] getManufacturers error:",
      error
    );

    return res.status(500).json({
      success: false,

      message:
        "Failed to fetch manufacturers",

      error:
        error.message,
    });
  }
}