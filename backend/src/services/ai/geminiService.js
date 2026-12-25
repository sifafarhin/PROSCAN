import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import fs from "fs";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY") {
  console.warn(
    "WARNING: GEMINI_API_KEY is not configured."
  );
}

const ai = new GoogleGenAI({
  apiKey,
});

const inspectionSchema = {
  type: "object",

  properties: {
    productName: {
      type: "string",
      description:
        "Product name exactly as visible on the package. Empty string if not visible.",
    },

    category: {
      type: "string",
      description: "Likely product category.",
    },

    brand: {
      type: "string",
      description:
        "Brand name visible on the package.",
    },

    manufacturer: {
      type: "string",
      description:
        "Manufacturer information visibly printed on the package.",
    },

    packerImporter: {
      type: "string",
      description:
        "Packer, importer or distributor information visibly printed on the package.",
    },

    mrp: {
      type: "string",
      description:
        "Maximum Retail Price exactly as visibly printed.",
    },

    netQuantity: {
      type: "string",
      description:
        "Net quantity exactly as visibly printed.",
    },

    countryOfOrigin: {
      type: "string",
      description:
        "Country of origin if visible.",
    },

    customerCare: {
      type: "string",
      description:
        "Customer care information if visible.",
    },

    dateInformation: {
      type: "string",
      description:
        "Manufacturing date, packing date, expiry, best-before or similar visible date information.",
    },

    declarationsFound: {
      type: "array",
      items: {
        type: "string",
      },
      description:
        "Important declarations visibly detected on the supplied package image.",
    },

    textReadability: {
      type: "string",
      enum: [
        "clear",
        "partially_clear",
        "poor",
        "not_assessable",
      ],
    },

    imageCoverage: {
      type: "string",
      enum: [
        "front",
        "back",
        "side",
        "top",
        "bottom",
        "multiple_panels",
        "unknown",
      ],
      description:
        "Which package panel is actually visible in the supplied image.",
    },

    evidenceQuality: {
      type: "string",
      enum: [
        "high",
        "medium",
        "low",
      ],
      description:
        "Quality of the visual evidence for inspection.",
    },

    visiblePanels: {
      type: "array",
      items: {
        type: "string",
      },
      description:
        "Package panels that can actually be seen in the supplied image.",
    },

    missingFromView: {
      type: "array",
      items: {
        type: "string",
      },
      description:
        "Declarations or package areas that cannot be assessed because they are outside the current camera view.",
    },

    observedIssues: {
      type: "array",

      items: {
        type: "object",

        properties: {
          title: {
            type: "string",
          },

          description: {
            type: "string",
          },

          severity: {
            type: "string",
            enum: [
              "low",
              "medium",
              "high",
              "critical",
            ],
          },

          evidence: {
            type: "string",
          },

          confidence: {
            type: "number",
          },
        },

        required: [
          "title",
          "description",
          "severity",
          "evidence",
          "confidence",
        ],
      },

      description:
        "Potentially relevant visual observations. These are NOT final legal findings.",
    },

    visualSummary: {
      type: "string",
    },
  },

  required: [
    "productName",
    "category",
    "brand",
    "manufacturer",
    "packerImporter",
    "mrp",
    "netQuantity",
    "countryOfOrigin",
    "customerCare",
    "dateInformation",
    "declarationsFound",
    "textReadability",
    "imageCoverage",
    "evidenceQuality",
    "visiblePanels",
    "missingFromView",
    "observedIssues",
    "visualSummary",
  ],
};


// ======================================
// GEMINI PACKAGE IMAGE ANALYSIS
// ======================================

export async function analyzePackageImage(
  imagePath,
  mimeType
) {
  if (
    !apiKey ||
    apiKey === "YOUR_GEMINI_API_KEY"
  ) {
    throw new Error(
      "GEMINI_API_KEY is not configured in backend .env"
    );
  }

  console.log(
    "ProScan: reading uploaded image..."
  );

  const base64Image =
    fs.readFileSync(
      imagePath,
      {
        encoding: "base64",
      }
    );

  const prompt = `
You are the visual inspection engine
for ProScan.

ProScan is an AI-assisted inspection
copilot for packaged commodity inspection
under Indian Legal Metrology requirements.

ARCHITECTURE:

AI SEES.
RULE ENGINE EVALUATES.
INSPECTOR CONFIRMS.

Your job is visual understanding only.

Analyze the supplied package image.

Extract ONLY information that is actually
visible in the image.

IMPORTANT:

1. Never invent text.

2. Never guess blurry text.

3. If information cannot be reliably read,
return an empty string.

4. Preserve visible values accurately.

5. Examine every visible package area.

6. Identify which package panel is actually
visible.

7. Do NOT assume the photograph shows the
entire package.

8. A declaration being absent from the
current photograph does NOT mean it is
legally absent from the package.

9. If a declaration may exist on another
package panel that is outside the image,
put it in missingFromView.

10. Never convert "not visible" into
"legally missing".

11. Never make a final legal compliance
decision.

12. Never invent a legal rule.

13. observedIssues are visual observations
only and require Rule Engine evaluation
and inspector verification.

14. Confidence must represent visual
certainty.

EVIDENCE:

Determine:

- imageCoverage
- evidenceQuality
- visiblePanels
- missingFromView

imageCoverage should represent the actual
package area shown.

Examples:

front
back
side
top
bottom
multiple_panels
unknown

evidenceQuality:

high = clear, focused and readable

medium = usable but some details are
unclear

low = poor lighting, blur, distance,
obstruction or insufficient visibility

missingFromView should contain information
that cannot reasonably be assessed because
the relevant package panel or area is not
visible.

Potential visual observations may include:

- unreadable text
- unclear MRP
- unclear net quantity
- unclear manufacturer information
- unclear importer information
- unclear date information
- potentially ambiguous declaration
- potentially unusual declaration

Do NOT call these definitive legal violations.

Return only structured JSON matching
the supplied schema.
`;

  console.log(
    "ProScan: sending image to Gemini..."
  );

  const response =
    await ai.models.generateContent({
      model: "gemini-2.5-flash",

      contents: [
        {
          inlineData: {
            mimeType,
            data: base64Image,
          },
        },

        {
          text: prompt,
        },
      ],

      config: {
        responseMimeType:
          "application/json",

        responseSchema:
          inspectionSchema,
      },
    });

  if (!response.text) {
    throw new Error(
      "Gemini returned an empty response."
    );
  }

  console.log(
    "ProScan: Gemini response received."
  );

  try {
    return JSON.parse(
      response.text
    );
  } catch (error) {
    console.error(
      "Gemini JSON parsing failed:",
      response.text
    );

    throw new Error(
      "Gemini returned invalid JSON."
    );
  }
}