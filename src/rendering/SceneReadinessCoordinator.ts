interface SceneReadyWaiter {
  readonly reject: (error: Error) => void;
  readonly resolve: () => void;
  readonly timeoutId: ReturnType<typeof setTimeout>;
}

export class SceneReadinessCoordinator {
  private readonly waiters = new Set<SceneReadyWaiter>();

  waitForNextReady(timeoutMs: number): Promise<void> {
    const safeTimeoutMs = Math.max(0, timeoutMs);
    return new Promise<void>((resolve, reject) => {
      const waiter: SceneReadyWaiter = {
        reject,
        resolve,
        timeoutId: setTimeout(() => {
          this.waiters.delete(waiter);
          reject(new Error(`Scene did not become ready within ${safeTimeoutMs} ms.`));
        }, safeTimeoutMs),
      };
      this.waiters.add(waiter);
    });
  }

  markReady(): void {
    this.settleAll((waiter) => waiter.resolve());
  }

  markFailed(message: string): void {
    this.settleAll((waiter) => waiter.reject(new Error(message)));
  }

  dispose(): void {
    this.markFailed("Scene readiness coordinator was disposed.");
  }

  private settleAll(settle: (waiter: SceneReadyWaiter) => void): void {
    const pendingWaiters = Array.from(this.waiters);
    this.waiters.clear();
    for (const waiter of pendingWaiters) {
      clearTimeout(waiter.timeoutId);
      settle(waiter);
    }
  }
}
