export function normalizeText(value) {

  if (
    value === null ||
    value === undefined
  ) {
    return "";
  }

  return String(value).trim();
}


export function getOverallStatus(results) {

  if (!results.length) {
    return "NOT_ASSESSABLE";
  }


  if (
    results.some(
      (result) =>
        result.status ===
        "POTENTIAL_NON_COMPLIANCE"
    )
  ) {

    return "POTENTIAL_NON_COMPLIANCE";
  }


  if (
    results.some(
      (result) =>
        result.status ===
        "REVIEW_REQUIRED"
    )
  ) {

    return "REVIEW_REQUIRED";
  }


  if (
    results.every(
      (result) =>
        result.status ===
        "COMPLIANT"
    )
  ) {

    return "COMPLIANT";
  }


  return "NOT_ASSESSABLE";
}


export function getOverallSeverity(
  results
) {

  const priority = {

    critical: 4,

    high: 3,

    medium: 2,

    low: 1,

  };


  let highest = "low";


  for (
    const result of results
  ) {

    const current =
      priority[result.severity] ||
      0;

    const existing =
      priority[highest] ||
      0;


    if (
      current > existing
    ) {

      highest =
        result.severity;
    }
  }


  return highest;
}


export function countStatuses(
  results
) {

  return {

    compliant:
      results.filter(
        (result) =>
          result.status ===
          "COMPLIANT"
      ).length,


    reviewRequired:
      results.filter(
        (result) =>
          result.status ===
          "REVIEW_REQUIRED"
      ).length,


    potentialNonCompliance:
      results.filter(
        (result) =>
          result.status ===
          "POTENTIAL_NON_COMPLIANCE"
      ).length,


    notAssessable:
      results.filter(
        (result) =>
          result.status ===
          "NOT_ASSESSABLE"
      ).length,

  };
}