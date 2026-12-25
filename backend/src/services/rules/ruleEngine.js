import {
  RULE_ENGINE_VERSION,
  RULE_DEFINITIONS,
} from "./ruleDefinitions.js";

import {
  getOverallStatus,
  getOverallSeverity,
  countStatuses,
} from "./ruleUtils.js";


// ======================================
// EVIDENCE ASSESSMENT
// ======================================

function assessEvidenceCoverage(
  product
) {

  const coverage =
    product.imageCoverage ||
    "unknown";


  const quality =
    product.evidenceQuality ||
    "low";


  const missing =
    Array.isArray(
      product.missingFromView
    )
      ? product.missingFromView
      : [];


  let status =
    "SUFFICIENT";


  if (
    coverage === "unknown" ||
    quality === "low"
  ) {

    status =
      "LIMITED";
  }


  if (
    missing.length > 0
  ) {

    status =
      "PARTIAL";
  }


  return {

    status,

    imageCoverage:
      coverage,

    evidenceQuality:
      quality,

    visiblePanels:
      Array.isArray(
        product.visiblePanels
      )
        ? product.visiblePanels
        : [],

    missingFromView:
      missing,

  };
}


// ======================================
// MAIN RULE ENGINE
// ======================================

export function evaluateCompliance(
  product
) {

  console.log("");

  console.log(
    "======================================"
  );

  console.log(
    "       PROSCAN RULE ENGINE"
  );

  console.log(
    "======================================"
  );


  console.log(
    "Rule version:",
    RULE_ENGINE_VERSION
  );


  // ======================================
  // EVIDENCE
  // ======================================

  const evidenceAssessment =
    assessEvidenceCoverage(
      product
    );


  console.log(
    "Evidence coverage:",
    evidenceAssessment.imageCoverage
  );

  console.log(
    "Evidence quality:",
    evidenceAssessment.evidenceQuality
  );

  console.log(
    "Evidence status:",
    evidenceAssessment.status
  );


  // ======================================
  // RULE EVALUATION
  // ======================================

  const results = [];


  for (
    const rule of RULE_DEFINITIONS
  ) {

    if (
      rule.status !==
      "active"
    ) {

      continue;
    }


    try {

      console.log(
        `Evaluating ${rule.id}...`
      );


      const evaluation =
        rule.evaluate(
          product
        );


      results.push({

        ruleId:
          rule.id,

        ruleName:
          rule.name,

        category:
          rule.category,

        source:
          rule.source,

        status:
          evaluation.status,

        severity:
          evaluation.severity,

        message:
          evaluation.message,

        evidence:
          evaluation.evidence ||
          "",

        inspectorAction:
          evaluation.inspectorAction ||
          "",

        evaluatedAt:
          new Date().toISOString(),

      });

    } catch (error) {

      console.error(
        `Rule failed: ${rule.id}`,
        error
      );


      results.push({

        ruleId:
          rule.id,

        ruleName:
          rule.name,

        category:
          rule.category,

        source:
          rule.source,

        status:
          "NOT_ASSESSABLE",

        severity:
          "medium",

        message:
          "This rule could not be evaluated automatically.",

        evidence:
          "",

        inspectorAction:
          "Manual inspection required.",

        evaluatedAt:
          new Date().toISOString(),

      });
    }
  }


  // ======================================
  // OVERALL RESULT
  // ======================================

  const overallStatus =
    getOverallStatus(
      results
    );


  const overallSeverity =
    getOverallSeverity(
      results
    );


  const statusCounts =
    countStatuses(
      results
    );


  const totalRules =
    results.length;


  const compliantRules =
    statusCounts.compliant;


  const complianceScore =
    totalRules > 0
      ? Math.round(
          (
            compliantRules /
            totalRules
          ) * 100
        )
      : 0;


  // ======================================
  // LOG RESULTS
  // ======================================

  console.log("");

  console.log(
    "Overall status:",
    overallStatus
  );

  console.log(
    "Overall severity:",
    overallSeverity
  );

  console.log(
    "Compliance score:",
    `${complianceScore}%`
  );

  console.log(
    "Rules evaluated:",
    totalRules
  );

  console.log(
    "======================================"
  );

  console.log("");


  // ======================================
  // RETURN
  // ======================================

  return {

    engineVersion:
      RULE_ENGINE_VERSION,

    evaluatedAt:
      new Date().toISOString(),


    overallStatus,

    overallSeverity,


    complianceScore,


    evidence:
      evidenceAssessment,


    summary: {

      totalRules,

      compliant:
        statusCounts.compliant,

      reviewRequired:
        statusCounts.reviewRequired,

      potentialNonCompliance:
        statusCounts.potentialNonCompliance,

      notAssessable:
        statusCounts.notAssessable,

    },


    results,

  };
}