/**
 * Adapter for chart/screenshot JPEGs. Some facts in the corpus exist *only* in
 * pixels — the revenue trend line, the NPS-by-segment bars, and the merchant
 * reconciliation screenshot that shows the R$2,140 Loyalty double-count bug. The
 * adapter attaches the image for vision extraction; locators are `region:{desc}`.
 */
import type { LoadedContent } from "./types.js";

export function loadImage(bytes: Buffer, mediaType: "image/jpeg" | "image/png"): LoadedContent {
  return {
    text:
      "This document is an image (chart or screenshot). Read every value, label, axis, " +
      "title, legend, and annotation visible in it. Facts here may exist nowhere else in " +
      "the corpus. Use `region:<short description>` as the locator for each extraction.",
    images: [{ mediaType, dataBase64: bytes.toString("base64") }],
    hints: { language: "en" },
  };
}
