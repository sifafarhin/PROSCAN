import mongoose from "mongoose";

const inspectionSchema = new mongoose.Schema(
  {
    inspectionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    source: {
      type: String,
      enum: ["UPLOAD", "CAMERA"],
      default: "UPLOAD",
    },

    imageCount: {
      type: Number,
      default: 0,
    },

    items: [
      {
        id: String,
        imageIndex: Number,

        image: {
          index: Number,
          originalName: String,
          filename: String,
          mimeType: String,
          size: Number,
        },

        analysis: {
          productName: String,
          category: String,
          brand: String,
          manufacturer: String,
          packerImporter: String,
          mrp: String,
          netQuantity: String,
          countryOfOrigin: String,
          customerCare: String,

          dateInformation: mongoose.Schema.Types.Mixed,

          declarationsFound: [String],

          textReadability: {
            type: String,
          },

          evidence: {
            imageCoverage: String,
            evidenceQuality: String,
            visiblePanels: [String],
            missingFromView: [String],
          },

          observedIssues: [
            {
              title: String,
              description: String,
              severity: String,
              evidence: String,
              confidence: Number,
            },
          ],

          visualSummary: String,
        },

        opencvQuality: {
          qualityScore: Number,
          overallStatus: String,

          resolution: {
            width: Number,
            height: Number,
          },

          blur: {
            variance: Number,
            status: String,
          },

          brightness: {
            value: Number,
            status: String,
          },

          contrast: {
            value: Number,
            status: String,
          },

          recommendations: [String],
        },

        compliance: {
          engineVersion: String,
          evaluatedAt: Date,

          overallStatus: String,
          overallSeverity: String,
          complianceScore: Number,

          evidence: mongoose.Schema.Types.Mixed,
          summary: mongoose.Schema.Types.Mixed,
          results: mongoose.Schema.Types.Mixed,
        },
      },
    ],

    summary: {
      totalProducts: Number,
      compliant: Number,
      reviewRequired: Number,
      nonCompliant: Number,
      averageScore: Number,
    },
  },
  {
    timestamps: true,
  }
);

const Inspection = mongoose.model("Inspection", inspectionSchema);

export default Inspection;