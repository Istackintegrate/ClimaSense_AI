type Level = "info" | "warn" | "error";
type Fields = Record<string, unknown>;

const SECRET_KEY = /key|token|authorization|password|secret|cookie/i;

/** Copies the fields and masks anything whose name looks like a credential. */
export function redact(fields: Fields): Fields {
  const out: Fields = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = SECRET_KEY.test(k) ? "[redacted]" : v;
  }
  return out;
}

export interface Logger {
  info(msg: string, fields?: Fields): void;
  warn(msg: string, fields?: Fields): void;
  error(msg: string, fields?: Fields): void;
}

export type Sink = (line: string) => void;

export function createLogger(base: Fields = {}, sink: Sink = (line) => console.log(line)): Logger {
  const write = (level: Level, msg: string, fields: Fields = {}) => {
    sink(JSON.stringify({ level, msg, ...redact(base), ...redact(fields) }));
  };
  return {
    info: (m, f) => write("info", m, f),
    warn: (m, f) => write("warn", m, f),
    error: (m, f) => write("error", m, f),
  };
}
