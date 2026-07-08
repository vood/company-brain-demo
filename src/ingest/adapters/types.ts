/** The uniform output every format adapter produces for the extractor. */
export interface LoadedContent {
  /**
   * Locator-annotated plain text the model reads. Adapters prefix lines/pages with
   * the same locator scheme the model is asked to cite (`L12`, `p2`, …), so the
   * provenance the model returns points back into the real document.
   */
  text: string;
  /** Images to attach for vision extraction (charts, screenshots). */
  images?: { mediaType: "image/jpeg" | "image/png"; dataBase64: string }[];
  /** Adapter-detected hints that document classification can use. */
  hints: {
    /** Primary language guess, "en" / "pt" / "mixed". */
    language: string;
    /** A title if the adapter can find one. */
    title?: string;
    /** An as-of date if the document states one, ISO. */
    asOf?: string | null;
  };
}
