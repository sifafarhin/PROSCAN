import express from "express";

import {
  analyzeInspection,
  getInspections,
  getInspectionById,
  getInspectionStats,
  getManufacturers,
} from "../controllers/inspectionController.js";

import {
  uploadInspectionImage,
} from "../middleware/uploadMiddleware.js";

const router = express.Router();

/*
|--------------------------------------------------------------------------
| Inspection routes
|--------------------------------------------------------------------------
*/

/**
 * Analyze + persist inspection
 *
 * Frontend sends:
 * FormData -> images
 *
 * Multer saves images into:
 * backend/uploads/
 */
router.post(
  "/analyze",
  uploadInspectionImage.array(
    "images",
    6
  ),
  analyzeInspection
);

/**
 * Dashboard statistics
 */
router.get(
  "/stats",
  getInspectionStats
);

/**
 * Manufacturer intelligence
 */
router.get(
  "/manufacturers",
  getManufacturers
);

/**
 * All inspections
 */
router.get(
  "/",
  getInspections
);

/**
 * Single inspection
 */
router.get(
  "/:id",
  getInspectionById
);

export default router;