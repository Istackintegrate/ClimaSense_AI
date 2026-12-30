import { errors } from "../core/errors";
import type { Lang, WeatherFacts } from "../models/types";

const LANGUAGE_NOTE: Record<Lang, string> = {
  en: "",
  ha: " Write the whole report in Hausa, in plain words a Northern Nigerian reader uses. Write times like 6:12 na yamma (na safe, na rana, na yamma, na dare).",
  fr: " Rédigez tout le rapport en français simple et clair. Écrivez les heures sur 12 heures, par exemple 6:12 du soir (du matin, de l'après-midi, du soir).",
};
import type { HttpDeps } from "./openMeteo";

const MESSAGES_URL = "https://api.anthropic.com/v1/messages";

/** The contract the report is held to. The grounding check in reportService enforces the first rule. */
export const REPORT_SYSTEM_PROMPT =
  "You are ClimaSense, a precise weather assistant. You receive live measurements as JSON. " +
  "Tell the user exactly what the weather is right now, then what to expect over the next few hours and today. " +
  "Use ONLY numbers and conditions present in the JSON, with their units; never guess, convert or invent values. " +
  "Write clock times from the JSON on the 12-hour clock (18:12 becomes 6:12 PM). " +
  "If something is not in the data, say you don't have it. Be direct, 4-6 sentences, plain text with no markdown, " +
  "and end with one practical tip (umbrella, sunscreen, hydration, etc.) only if the data supports it.";

export interface AnthropicSettings {
  apiKey: string;
  model: string;
}

/** Returns the model's text, or null if it sent none. Throws an upstream error on any failure. */
export async function requestReport(facts: WeatherFacts, settings: AnthropicSettings, deps: HttpDeps, lang: Lang = "en"): Promise<string | null> {
  let res: Response;
  try {
    res = await deps.fetch(MESSAGES_URL, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": settings.apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: settings.model,
        max_tokens: 400,
        system: REPORT_SYSTEM_PROMPT + LANGUAGE_NOTE[lang],
        messages: [{ role: "user", content: JSON.stringify(facts) }],
      }),
      signal: AbortSignal.timeout(deps.timeoutMs),
    });
  } catch {
    throw errors.upstream();
  }
  if (!res.ok) throw errors.upstream();
  const body = (await res.json().catch(() => null)) as { content?: { type: string; text?: string }[] } | null;
  const text = (body?.content ?? [])
    .filter((b) => b.type === "text" && typeof b.text === "string")
    .map((b) => b.text)
    .join("\n")
    .trim();
  return text || null;
}
