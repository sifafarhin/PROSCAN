import fs from "fs";
import path from "path";

const storageDir = path.join(process.cwd(), "src", "services", "storage");
const storageFile = path.join(storageDir, "inspections.json");

function ensureStorage() {
  if (!fs.existsSync(storageDir)) {
    fs.mkdirSync(storageDir, { recursive: true });
  }

  if (!fs.existsSync(storageFile)) {
    fs.writeFileSync(storageFile, "[]", "utf8");
  }
}

function readInspections() {
  ensureStorage();

  try {
    const data = fs.readFileSync(storageFile, "utf8");
    return JSON.parse(data || "[]");
  } catch {
    return [];
  }
}

function writeInspections(inspections) {
  ensureStorage();

  fs.writeFileSync(
    storageFile,
    JSON.stringify(inspections, null, 2),
    "utf8"
  );
}

export function saveInspection(inspection) {
  const inspections = readInspections();

  inspections.unshift(inspection);

  writeInspections(inspections);

  return inspection;
}

export function getInspections() {
  return readInspections();
}

export function getInspectionById(id) {
  return readInspections().find(
    (inspection) => inspection.id === id
  );
}

export function getAnalytics() {
  const inspections = readInspections();

  const total = inspections.length;

  const compliant = inspections.filter(
    (item) =>
      item.compliance?.overallStatus === "COMPLIANT"
  ).length;

  const reviewRequired = inspections.filter(
    (item) =>
      item.compliance?.overallStatus === "REVIEW_REQUIRED"
  ).length;

  const potentialIssues = inspections.filter(
    (item) =>
      item.compliance?.overallStatus ===
      "POTENTIAL_NON_COMPLIANCE"
  ).length;

  const scores = inspections
    .map((item) => item.compliance?.complianceScore)
    .filter((value) => typeof value === "number");

  const averageScore = scores.length
    ? Math.round(
        scores.reduce((sum, value) => sum + value, 0) /
          scores.length
      )
    : 0;

  const issueMap = {};

  inspections.forEach((inspection) => {
    (inspection.analysis?.observedIssues || []).forEach(
      (issue) => {
        const key = issue.title || "Other";

        issueMap[key] = (issueMap[key] || 0) + 1;
      }
    );
  });

  const topIssues = Object.entries(issueMap)
    .map(([name, count]) => ({
      name,
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const manufacturerMap = {};

  inspections.forEach((inspection) => {
    const manufacturer =
      inspection.analysis?.manufacturer ||
      inspection.analysis?.packerImporter ||
      "Unknown Manufacturer";

    if (!manufacturerMap[manufacturer]) {
      manufacturerMap[manufacturer] = {
        name: manufacturer,
        inspections: 0,
        findings: 0,
        compliant: 0,
        reviewRequired: 0,
        potentialIssues: 0,
      };
    }

    const item = manufacturerMap[manufacturer];

    item.inspections += 1;

    const status =
      inspection.compliance?.overallStatus;

    if (status === "COMPLIANT") {
      item.compliant += 1;
    }

    if (status === "REVIEW_REQUIRED") {
      item.reviewRequired += 1;
    }

    if (status === "POTENTIAL_NON_COMPLIANCE") {
      item.potentialIssues += 1;
    }

    item.findings +=
      inspection.analysis?.observedIssues?.length || 0;
  });

  const manufacturers = Object.values(manufacturerMap)
    .map((manufacturer) => {
      const complianceRate =
        manufacturer.inspections > 0
          ? Math.round(
              (manufacturer.compliant /
                manufacturer.inspections) *
                100
            )
          : 0;

      let risk = "LOW";

      if (
        manufacturer.potentialIssues >= 3 ||
        complianceRate < 50
      ) {
        risk = "HIGH";
      } else if (
        manufacturer.reviewRequired >= 2 ||
        complianceRate < 75
      ) {
        risk = "MEDIUM";
      }

      return {
        ...manufacturer,
        complianceRate,
        risk,
      };
    })
    .sort((a, b) => b.findings - a.findings);

  return {
    total,
    compliant,
    reviewRequired,
    potentialIssues,
    averageScore,
    topIssues,
    manufacturers,
  };
}