import { errors } from "../core/errors";
import type { MailConfig } from "../core/config";
import type { HttpDeps } from "./openMeteo";

export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** e.g. List-Unsubscribe, so phones show a one-tap unsubscribe button. */
  headers?: Record<string, string>;
}

export interface Mailer {
  send(m: Email): Promise<void>;
}

/** Gmail with an App Password: free, up to about 500 messages a day, no domain needed. */
function gmail(cfg: Extract<MailConfig, { kind: "gmail" }>): Mailer {
  let transport: { sendMail(o: Record<string, unknown>): Promise<unknown> } | null = null;
  return {
    async send(m) {
      if (!transport) {
        const mod = (await import("nodemailer")) as unknown as { default?: unknown; createTransport?: unknown };
        const nm = (mod.createTransport ? mod : mod.default) as { createTransport(o: Record<string, unknown>): typeof transport };
        transport = nm.createTransport({ service: "gmail", auth: { user: cfg.user, pass: cfg.appPassword } });
      }
      try {
        await transport!.sendMail({ from: `ClimaSense <${cfg.user}>`, to: m.to, subject: m.subject, text: m.text, html: m.html, headers: m.headers ?? {} });
      } catch {
        throw errors.upstream();
      }
    },
  };
}

/** Resend over HTTPS, for when there is a verified sending domain. */
function resend(cfg: Extract<MailConfig, { kind: "resend" }>, http: HttpDeps): Mailer {
  return {
    async send(m) {
      let res: Response;
      try {
        res = await http.fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { authorization: `Bearer ${cfg.apiKey}`, "content-type": "application/json" },
          body: JSON.stringify({ from: cfg.from, to: [m.to], subject: m.subject, text: m.text, html: m.html, headers: m.headers ?? {} }),
          signal: AbortSignal.timeout(http.timeoutMs),
        });
      } catch {
        throw errors.upstream();
      }
      if (!res.ok) throw errors.upstream();
    },
  };
}

export function createMailer(cfg: MailConfig, http: HttpDeps): Mailer {
  return cfg.kind === "gmail" ? gmail(cfg) : resend(cfg, http);
}

/** Collects messages instead of sending them (tests). */
export function memoryMailer(fail = false): Mailer & { sent: Email[] } {
  const sent: Email[] = [];
  return {
    sent,
    async send(m) {
      if (fail) throw errors.upstream();
      sent.push(m);
    },
  };
}
