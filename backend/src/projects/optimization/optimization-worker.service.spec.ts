import { Worker } from 'node:worker_threads';
import { describe, expect, it } from 'vitest';
import { OptimizationWorkerService } from './optimization-worker.service.js';

const graph = { capacity: [], demand: ['1e0'], eligible: [[]] };
class ControlledWorker extends OptimizationWorkerService {
  worker?: Worker;
  crash = false;
  protected override startWorker() {
    this.worker = new Worker(this.crash ? 'throw Error("fixture failure")' : 'for (;;) {}', { eval: true });
    return this.worker;
  }
}

describe('solver worker lifecycle', () => {
  it('terminates a real CPU worker, releases owner and handles a crash on retry', async () => {
    const service = new ControlledWorker();
    const pending = service.admit('pm1', () => service.solve(graph));
    const timedOut = expect(pending).rejects.toMatchObject({ response: { code: 'OPTIMIZATION_TIMEOUT' } });
    await expect(service.admit('pm1', async () => 1)).rejects.toMatchObject({ response: { code: 'OPTIMIZATION_BUSY' } });
    const independent = await new Promise(resolve => setTimeout(() => resolve('responsive'), 25));
    expect(independent).toBe('responsive');
    await timedOut;
    expect(service.worker?.threadId).toBe(-1);
    service.crash = true;
    await expect(service.admit('pm1', () => service.solve(graph))).rejects.toMatchObject({ response: { code: 'OPTIMIZATION_UNAVAILABLE' } });
    expect(service.worker?.threadId).toBe(-1);
    await service.onModuleDestroy();
  }, 6000);

  it('rejects a third admission and releases a slot on success', async () => {
    const service = new OptimizationWorkerService();
    let end!: () => void;
    const barrier = new Promise<void>(resolve => { end = resolve; });
    const a = service.admit('pm1', () => barrier);
    const b = service.admit('pm2', () => barrier);
    await expect(service.admit('pm3', async () => 1)).rejects.toMatchObject({ response: { code: 'OPTIMIZATION_BUSY' } });
    end();
    await Promise.all([a, b]);
    expect(await service.admit('pm3', async () => 1)).toBe(1);
  });
});
