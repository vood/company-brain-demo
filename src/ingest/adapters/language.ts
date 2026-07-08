/**
 * A tiny, dependency-free language guesser. Good enough to distinguish the corpus's
 * Portuguese content (the Brasil emails and chatter) from English and to flag genuine
 * bilingual documents. Not a general-purpose classifier.
 */

const PT_MARKERS =
  /\b(não|está|você|obrigad|conciliação|redenç|semanas|preciso|relatório|meses|bom dia|muito bem|equipe|conta(dor)?|fechamento)\b/gi;
const EN_MARKERS =
  /\b(the|and|revenue|team|report|weeks|because|please|update|meeting|customer|pipeline)\b/gi;

/** Returns "pt", "en", or "mixed". */
export function guessLanguage(text: string): string {
  const sample = text.slice(0, 4000);
  const pt = (sample.match(PT_MARKERS) ?? []).length;
  const en = (sample.match(EN_MARKERS) ?? []).length;
  if (pt === 0 && en === 0) return "en";
  const ratio = pt / (pt + en);
  if (ratio > 0.6) return "pt";
  if (ratio > 0.15) return "mixed";
  return "en";
}
