/**
 * Browser-compatible stub for Node.js `node:async_hooks`.
 * Firebase v12 imports AsyncLocalStorage at module level — this stub
 * satisfies the import without crashing in a browser / Vite client bundle.
 */

export class AsyncLocalStorage<T> {
  private store: T | undefined;

  run<R>(store: T, callback: (...args: unknown[]) => R, ...args: unknown[]): R {
    const prev = this.store;
    this.store = store;
    try {
      return callback(...args);
    } finally {
      this.store = prev;
    }
  }

  getStore(): T | undefined {
    return this.store;
  }

  enterWith(store: T): void {
    this.store = store;
  }

  disable(): void {
    /* no-op in browser */
  }
}

export class AsyncResource {
  constructor(_type: string) {}
  runInAsyncScope<R>(fn: () => R): R {
    return fn();
  }
  static bind<T extends (...args: unknown[]) => unknown>(fn: T): T {
    return fn;
  }
}

export function createHook() {
  return { enable: () => {}, disable: () => {} };
}

export function executionAsyncId(): number {
  return 0;
}

export function triggerAsyncId(): number {
  return 0;
}

export default {
  AsyncLocalStorage,
  AsyncResource,
  createHook,
  executionAsyncId,
  triggerAsyncId,
};
