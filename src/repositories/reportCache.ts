interface Entry {
  at: number;
  text: string;
}

/** Remembers AI reports per place for a short time and caps how many the model may write per hour. */
export class ReportCache {
  private readonly entries = new Map<string, Entry>();
  private windowStart = 0;
  private used = 0;

  constructor(
    private readonly ttlMs: number,
    private readonly maxPerHour: number,
    private readonly now: () => number = Date.now,
  ) {}

  get(key: string): string | undefined {
    const e = this.entries.get(key);
    if (e && this.now() - e.at < this.ttlMs) return e.text;
    return undefined;
  }

  set(key: string, text: string): void {
    this.entries.set(key, { at: this.now(), text });
    if (this.entries.size > 200) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
  }

  /** Returns true and counts the call if the hourly budget allows one more model call. */
  tryUseBudget(): boolean {
    const t = this.now();
    if (t - this.windowStart >= 3_600_000) {
      this.windowStart = t;
      this.used = 0;
    }
    if (this.used >= this.maxPerHour) return false;
    this.used++;
    return true;
  }
}
