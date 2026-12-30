import type { Lang } from "../models/types";

/** Pick the wording for the reader's language: English, Hausa or French. */
export function tr(lang: Lang, en: string, ha: string, fr: string): string {
  return lang === "ha" ? ha : lang === "fr" ? fr : en;
}
