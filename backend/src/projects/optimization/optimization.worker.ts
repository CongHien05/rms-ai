import { parentPort, workerData } from 'node:worker_threads';
import { solveExactFlow, type FlowInput } from './exact-max-flow.js';

const { input, deadline } = workerData as { input: FlowInput; deadline: bigint };
try {
  const result = solveExactFlow(input, () => {
    if (process.hrtime.bigint() >= deadline) throw new Error('Deadline exceeded.');
  });
  parentPort?.postMessage(result);
} catch {
  parentPort?.postMessage(null);
}
