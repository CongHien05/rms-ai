import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { Worker } from 'node:worker_threads';
import type { FlowInput, FlowResult } from './exact-max-flow.js';
import { optimizationError, optimizationLimits } from './optimization-limits.js';

@Injectable()
export class OptimizationWorkerService implements OnModuleDestroy {
  private readonly active = new Set<Worker>();
  private readonly owners = new Set<string>();
  private stopping = false;

  async admit<T>(accountId: string, action: () => Promise<T>): Promise<T> {
    if (this.stopping || this.owners.has(accountId) || this.owners.size >= optimizationLimits.workers) {
      throw optimizationError('OPTIMIZATION_BUSY');
    }
    this.owners.add(accountId);
    try {
      return await action();
    } finally {
      this.owners.delete(accountId);
    }
  }

  solve(input: FlowInput): Promise<FlowResult> {
    if (this.stopping || this.active.size >= optimizationLimits.workers) {
      return Promise.reject(optimizationError('OPTIMIZATION_BUSY'));
    }
    const deadline = process.hrtime.bigint() + BigInt(optimizationLimits.timeoutMs) * 1_000_000n;
    let worker: Worker;
    try {
      worker = this.startWorker(input, deadline);
    } catch {
      return Promise.reject(optimizationError('OPTIMIZATION_UNAVAILABLE'));
    }
    this.active.add(worker);
    return new Promise((resolve, reject) => {
      let result: FlowResult | null = null;
      let timedOut = false;
      const stop = () => {
        timedOut = true;
        void worker.terminate().catch(() => {});
      };
      const remaining = Math.max(0, Math.ceil(Number(deadline - process.hrtime.bigint()) / 1_000_000));
      const timer = setTimeout(stop, remaining);
      worker.once('message', (message: FlowResult | null) => {
        if (process.hrtime.bigint() >= deadline) stop();
        else result = message;
      });
      worker.once('error', () => { result = null; });
      worker.once('exit', code => {
        clearTimeout(timer);
        this.active.delete(worker);
        if (timedOut || process.hrtime.bigint() >= deadline) reject(optimizationError('OPTIMIZATION_TIMEOUT'));
        else if (code !== 0 || !result) reject(optimizationError('OPTIMIZATION_UNAVAILABLE'));
        else resolve(result);
      });
    });
  }

  protected startWorker(input: FlowInput, deadline: bigint) {
    return new Worker(new URL('./optimization.worker.js', import.meta.url), {
      workerData: { input, deadline }, env: {}, execArgv: [],
    });
  }

  async onModuleDestroy() {
    this.stopping = true;
    await Promise.allSettled([...this.active].map(worker => worker.terminate()));
  }
}
