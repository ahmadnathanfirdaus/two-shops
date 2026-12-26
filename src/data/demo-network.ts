/** What a network would do to every request: take a while, and fail now and then. */
export class DemoNetwork {
  private failsNext = false;
  isSlow = false;
  private readonly isInstant: boolean;

  constructor({ isInstant = false }: { isInstant?: boolean } = {}) {
    this.isInstant = isInstant;
  }

  failNext(): void { this.failsNext = true; }
  get willFail(): boolean { return this.failsNext; }

  async request<T>(signal: AbortSignal, answer: () => Promise<T> | T): Promise<T> {
    if (!this.isInstant) await this.wait(this.isSlow ? 1800 : 120 + Math.random() * 160, signal);
    signal.throwIfAborted();
    if (this.failsNext) {
      this.failsNext = false;
      throw new Error("The connection was lost.");
    }
    return answer();
  }

  private wait(duration: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, duration);
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(signal.reason);
      }, { once: true });
    });
  }
}
