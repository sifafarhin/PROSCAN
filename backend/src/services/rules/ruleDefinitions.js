export const RULE_ENGINE_VERSION =
  "LM-PCR-2011-2026.1";


export const RULE_DEFINITIONS = [

  // ======================================
  // PRODUCT IDENTIFICATION
  // ======================================

  {
    id: "LM-PKG-001",

    name:
      "Product identification",

    category:
      "mandatory_declaration",

    source:
      "Legal Metrology (Packaged Commodities) Rules, 2011",

    status:
      "active",

    evaluate(product) {

      const value =
        product.productName?.trim();

      if (!value) {

        return {
          status:
            "REVIEW_REQUIRED",

          severity:
            "medium",

          message:
            "Product identification could not be reliably extracted from the supplied image.",

          evidence:
            "",

          inspectorAction:
            "Capture a clearer image showing the product identity.",
        };
      }

      return {

        status:
          "COMPLIANT",

        severity:
          "low",

        message:
          "Product identification is visible.",

        evidence:
          value,

        inspectorAction:
          "",
      };
    },
  },


  // ======================================
  // NET QUANTITY
  // ======================================

  {
    id: "LM-PKG-002",

    name:
      "Net quantity declaration",

    category:
      "mandatory_declaration",

    source:
      "Legal Metrology (Packaged Commodities) Rules, 2011",

    status:
      "active",

    evaluate(product) {

      const value =
        product.netQuantity?.trim();

      if (!value) {

        return {

          status:
            "REVIEW_REQUIRED",

          severity:
            "high",

          message:
            "Net quantity could not be reliably extracted from the supplied image.",

          evidence:
            "",

          inspectorAction:
            "Capture the package panel containing the net quantity declaration.",
        };
      }

      return {

        status:
          "COMPLIANT",

        severity:
          "low",

        message:
          "Net quantity information is visible.",

        evidence:
          value,

        inspectorAction:
          "",
      };
    },
  },


  // ======================================
  // MRP
  // ======================================

  {
    id: "LM-PKG-003",

    name:
      "Maximum Retail Price",

    category:
      "mandatory_declaration",

    source:
      "Legal Metrology (Packaged Commodities) Rules, 2011",

    status:
      "active",

    evaluate(product) {

      const value =
        product.mrp?.trim();

      if (!value) {

        return {

          status:
            "REVIEW_REQUIRED",

          severity:
            "high",

          message:
            "MRP could not be reliably extracted from the supplied image.",

          evidence:
            "",

          inspectorAction:
            "Capture a clearer image of the price declaration.",
        };
      }

      return {

        status:
          "COMPLIANT",

        severity:
          "low",

        message:
          "MRP information is visible.",

        evidence:
          value,

        inspectorAction:
          "",
      };
    },
  },


  // ======================================
  // MANUFACTURER / PACKER / IMPORTER
  // ======================================

  {
    id: "LM-PKG-004",

    name:
      "Manufacturer / packer / importer information",

    category:
      "mandatory_declaration",

    source:
      "Legal Metrology (Packaged Commodities) Rules, 2011",

    status:
      "active",

    evaluate(product) {

      const manufacturer =
        product.manufacturer?.trim();

      const packerImporter =
        product.packerImporter?.trim();

      const declarations =
        Array.isArray(
          product.declarationsFound
        )
          ? product.declarationsFound
          : [];


      const businessDeclaration =
        declarations.find((item) =>
          /manufacturer|manufactured|packer|packed|importer|imported|pkg\.\s*material\s*mfd\.\s*by/i.test(
            item
          )
        );


      if (
        !manufacturer &&
        !packerImporter &&
        !businessDeclaration
      ) {

        return {

          status:
            "REVIEW_REQUIRED",

          severity:
            "medium",

          message:
            "A manufacturer, packer or importer declaration could not be reliably identified in the supplied image.",

          evidence:
            "",

          inspectorAction:
            "Capture all remaining package panels before concluding that the declaration is absent.",
        };
      }


      if (
        businessDeclaration &&
        !manufacturer &&
        !packerImporter
      ) {

        return {

          status:
            "REVIEW_REQUIRED",

          severity:
            "medium",

          message:
            "Business-entity information is visible, but its legal role requires inspector verification.",

          evidence:
            businessDeclaration,

          inspectorAction:
            "Verify whether the visible declaration identifies the manufacturer, packer or importer of the packaged commodity.",
        };
      }


      return {

        status:
          "REVIEW_REQUIRED",

        severity:
          "medium",

        message:
          "Manufacturer / packer / importer information is visible and should be verified against the complete package.",

        evidence:
          manufacturer ||
          packerImporter,

        inspectorAction:
          "Verify the declared legal entity and address against the package.",
      };
    },
  },


  // ======================================
  // DATE / BATCH
  // ======================================

  {
    id: "LM-PKG-005",

    name:
      "Date and batch information",

    category:
      "mandatory_declaration",

    source:
      "Legal Metrology (Packaged Commodities) Rules, 2011",

    status:
      "active",

    evaluate(product) {

      const value =
        product.dateInformation?.trim();

      if (!value) {

        return {

          status:
            "REVIEW_REQUIRED",

          severity:
            "medium",

          message:
            "Date or batch information could not be reliably extracted.",

          evidence:
            "",

          inspectorAction:
            "Capture a clearer image of the date and batch declaration.",
        };
      }

      return {

        status:
          "COMPLIANT",

        severity:
          "low",

        message:
          "Date and/or batch information is visible.",

        evidence:
          value,

        inspectorAction:
          "",
      };
    },
  },


  // ======================================
  // READABILITY
  // ======================================

  {
    id: "LM-PKG-006",

    name:
      "Label readability",

    category:
      "presentation",

    source:
      "Legal Metrology (Packaged Commodities) Rules, 2011",

    status:
      "active",

    evaluate(product) {

      const readability =
        product.textReadability;


      switch (readability) {

        case "clear":

          return {

            status:
              "COMPLIANT",

            severity:
              "low",

            message:
              "Visible declarations appear readable in the supplied image.",

            evidence:
              "AI visual assessment: clear",

            inspectorAction:
              "",
          };


        case "partially_clear":

          return {

            status:
              "REVIEW_REQUIRED",

            severity:
              "medium",

            message:
              "Some declarations may require closer inspection.",

            evidence:
              "AI visual assessment: partially clear",

            inspectorAction:
              "Capture a higher-resolution image of the affected declaration.",
          };


        case "poor":

          return {

            status:
              "REVIEW_REQUIRED",

            severity:
              "high",

            message:
              "The supplied image does not provide sufficient readability for reliable automated assessment.",

            evidence:
              "AI visual assessment: poor",

            inspectorAction:
              "Retake the image at closer range with adequate lighting and focus.",
          };


        default:

          return {

            status:
              "NOT_ASSESSABLE",

            severity:
              "medium",

            message:
              "Readability could not be assessed reliably.",

            evidence:
              "",

            inspectorAction:
              "Capture a clearer package image.",
          };
      }
    },
  },


  // ======================================
  // AMBIGUOUS DECLARATIONS
  // ======================================

  {
    id: "LM-PKG-007",

    name:
      "Potentially ambiguous declarations",

    category:
      "declaration_quality",

    source:
      "Legal Metrology (Packaged Commodities) Rules, 2011",

    status:
      "active",

    evaluate(product) {

      const issues =
        Array.isArray(
          product.observedIssues
        )
          ? product.observedIssues
          : [];


      const ambiguity =
        issues.find((issue) =>
          /ambigu|unclear|uncertain/i.test(
            `${issue.title} ${issue.description}`
          )
        );


      if (!ambiguity) {

        return {

          status:
            "COMPLIANT",

          severity:
            "low",

          message:
            "No ambiguity was identified by the visual extraction layer.",

          evidence:
            "",

          inspectorAction:
            "",
        };
      }


      return {

        status:
          "REVIEW_REQUIRED",

        severity:
          "medium",

        message:
          "The AI identified potentially ambiguous package information. This requires human verification.",

        evidence:
          ambiguity.evidence ||
          "",

        inspectorAction:
          "Inspect the original package and verify the declaration directly.",
      };
    },
  },


  // ======================================
  // MISLEADING / NON-STANDARD
  // ======================================

  {
    id: "LM-PKG-008",

    name:
      "Potentially misleading or non-standard declaration",

    category:
      "declaration_quality",

    source:
      "Legal Metrology (Packaged Commodities) Rules, 2011",

    status:
      "active",

    evaluate(product) {

      const issues =
        Array.isArray(
          product.observedIssues
        )
          ? product.observedIssues
          : [];


      const suspicious =
        issues.find((issue) =>
          /mislead|misleading|non-standard|suspicious/i.test(
            `${issue.title} ${issue.description}`
          )
        );


      if (!suspicious) {

        return {

          status:
            "COMPLIANT",

          severity:
            "low",

          message:
            "No potentially misleading or non-standard declaration was identified by the visual extraction layer.",

          evidence:
            "",

          inspectorAction:
            "",
        };
      }


      return {

        status:
          "REVIEW_REQUIRED",

        severity:
          "high",

        message:
          "The AI identified a potentially misleading or non-standard declaration. Legal determination requires human verification.",

        evidence:
          suspicious.evidence ||
          "",

        inspectorAction:
          "Verify the original package, applicable rule and supporting evidence before taking enforcement action.",
      };
    },
  },


  // ======================================
  // IMAGE EVIDENCE
  // ======================================

  {
    id: "LM-EVD-001",

    name:
      "Image evidence coverage",

    category:
      "evidence",

    source:
      "ProScan evidence assessment",

    status:
      "active",

    evaluate(product) {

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


      if (
        coverage === "unknown" ||
        quality === "low"
      ) {

        return {

          status:
            "REVIEW_REQUIRED",

          severity:
            "medium",

          message:
            "The supplied image does not provide sufficient evidence coverage for reliable automated assessment.",

          evidence:
            `Coverage: ${coverage}; Quality: ${quality}`,

          inspectorAction:
            "Capture additional photographs covering the remaining package panels.",
        };
      }


      if (missing.length > 0) {

        return {

          status:
            "REVIEW_REQUIRED",

          severity:
            "medium",

          message:
            "Some package information may be outside the supplied image.",

          evidence:
            `Not visible in current view: ${missing.join(
              ", "
            )}`,

          inspectorAction:
            "Capture the missing package panels before concluding that declarations are absent.",
        };
      }


      return {

        status:
          "COMPLIANT",

        severity:
          "low",

        message:
          "The supplied image provides adequate visual evidence for the assessed package area.",

        evidence:
          `Coverage: ${coverage}; Quality: ${quality}`,

        inspectorAction:
          "",
      };
    },
  },

];