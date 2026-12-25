import {
  getInspections as readInspections,
  getInspectionById,
  getAnalytics,
} from "../services/storage/inspectionStore.js";

export function getInspections(req, res) {
  const inspections = readInspections();

  res.json({
    success: true,
    count: inspections.length,
    inspections,
  });
}

export function getInspection(req, res) {
  const inspection = getInspectionById(req.params.id);

  if (!inspection) {
    return res.status(404).json({
      success: false,
      message: "Inspection not found.",
    });
  }

  res.json({
    success: true,
    inspection,
  });
}

export function getAnalyticsData(req, res) {
  res.json({
    success: true,
    analytics: getAnalytics(),
  });
}

export function getManufacturers(req, res) {
  const analytics = getAnalytics();

  res.json({
    success: true,
    manufacturers: analytics.manufacturers,
  });
}