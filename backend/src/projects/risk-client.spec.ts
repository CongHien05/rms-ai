import { assessmentDateInVietnam } from './project-risk.service.js';
import { RiskClient, type RiskRequest } from './risk-client.js';
import { TaskStatus } from '../tasks/task-status.enum.js';

const request: RiskRequest = {
  projectId: 'project-1',
  assessmentDate: '2026-11-18',
  tasks: [{ status: TaskStatus.TODO, dueDate: '2026-11-25' }],
};
const scored = {
  projectId: request.projectId,
  status: 'scored',
  probability: 0.25,
  modelVersion: 'synthetic-logreg-v1',
  eligibleTaskCount: 1,
  openTasksMissingDeadline: 0,
};
const explanation = {
  intercept: 0.17176573870114065,
  logit: -1.0267118229935226,
  contributions: [
    { featureName: 'eligible_task_count', featureValue: 1, contribution: 0.38775679253811374 },
    { featureName: 'blocked_task_count', featureValue: 1, contribution: 1.5982452756635226 },
    { featureName: 'todo_task_count', featureValue: 0, contribution: 0 },
    { featureName: 'due_within_two_days_count', featureValue: 0, contribution: 0 },
    { featureName: 'mean_days_to_due', featureValue: 7, contribution: -3.1844796298962996 },
  ],
};
const scoredWithExplanation = { ...scored, probability: 0.2637220822888594, explanation };

describe('RiskClient', () => {
  const client = new RiskClient();
  const fixtureToken = Buffer.alloc(32, 17).toString('base64url');
  beforeEach(() => vi.stubEnv('RISK_SERVICE_TOKEN', fixtureToken));
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts to the configured service with timeout and preserves the prediction', async () => {
    vi.stubEnv('AI_SERVICE_URL', 'https://ai.local:8100/');
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json(scored));
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    await expect(client.predict(request)).resolves.toEqual(scored);
    expect(timeout).toHaveBeenCalledWith(4000);
    expect(fetch).toHaveBeenCalledWith('https://ai.local:8100/risk/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Risk-Service-Token': fixtureToken },
      redirect: 'manual',
      body: JSON.stringify(request),
      signal: expect.any(AbortSignal),
    });
  });

  it.each([
    { projectId: 'wrong-project' },
    { probability: 1.5 },
    { modelVersion: null },
    { eligibleTaskCount: -1 },
    { status: 'missing_deadlines' },
  ])('rejects invalid prediction %j', async (changes) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({ ...scored, ...changes }),
    );
    await expect(client.predict(request)).rejects.toMatchObject({
      status: 502,
    });
  });

  it.each(['missing_deadlines', 'no_tasks_due_in_window'])(
    'preserves %s',
    async (status) => {
      const prediction = {
        ...scored,
        status,
        probability: null,
        modelVersion: null,
        eligibleTaskCount: 0,
        openTasksMissingDeadline: status === 'missing_deadlines' ? 1 : 0,
      };
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        Response.json(prediction),
      );
      await expect(client.predict(request)).resolves.toEqual(prediction);
    },
  );

  it('reports downstream HTTP and malformed JSON errors as 502', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response('invalid JSON'));
    await expect(client.predict(request)).rejects.toMatchObject({
      status: 502,
    });
    await expect(client.predict(request)).rejects.toMatchObject({
      status: 502,
    });
  });

  it('reports connection failure and timeout without a default probability', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new TypeError('unavailable'),
    );
    await expect(client.predict(request)).rejects.toMatchObject({
      status: 503,
    });
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort());
    await expect(client.predict(request)).rejects.toMatchObject({
      status: 504,
    });
  });

  it('can score a fresh request after timing out while reading the previous body', async () => {
    const controller = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(controller.signal);
    const delayed = new Response(new ReadableStream({ pull(stream) {
      controller.abort();
      stream.error(controller.signal.reason);
    } }));
    const fetch = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(delayed)
      .mockResolvedValueOnce(Response.json(scored));
    await expect(client.predict(request)).rejects.toMatchObject({ status: 504 });
    await expect(client.predict(request)).resolves.toEqual(scored);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('rejects an otherwise valid response exceeding the persisted Risk body limit', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ ...scored, padding: 'x'.repeat(65536) }));
    await expect(client.predict(request)).rejects.toMatchObject({ status: 502 });
  });

  it('forwards verified signed explanation terms and removes unrelated fields', async () => {
    const enriched = {
      ...explanation,
      extras: 'not a contract field',
      contributions: explanation.contributions.map(term => ({ ...term, extra: true })),
    };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ ...scoredWithExplanation, explanation: enriched }));
    const blocked = { ...request, tasks: [{ status: TaskStatus.BLOCKED, dueDate: '2026-11-25' }] };
    await expect(client.predict(blocked)).resolves.toEqual(scoredWithExplanation);
  });

  it('keeps a valid explanation for 10,000 eligible tasks from Python inference', async () => {
    const eligibleTaskCount = 10_000;
    const largeScore = {
      ...scored,
      probability: 1,
      eligibleTaskCount,
      explanation: {
        intercept: explanation.intercept,
        logit: 17679.817976170063,
        contributions: [
          { featureName: 'eligible_task_count', featureValue: eligibleTaskCount, contribution: 3877.5679253811372 },
          { featureName: 'blocked_task_count', featureValue: 0, contribution: 0 },
          { featureName: 'todo_task_count', featureValue: eligibleTaskCount, contribution: 10400.511236595587 },
          { featureName: 'due_within_two_days_count', featureValue: eligibleTaskCount, contribution: 3402.02197411605 },
          { featureName: 'mean_days_to_due', featureValue: 1, contribution: -0.45492566141375707 },
        ],
      },
    };
    const tasks = Array.from({ length: eligibleTaskCount }, () => ({
      status: TaskStatus.TODO, dueDate: '2026-11-19',
    }));
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(largeScore));
    await expect(client.predict({ ...request, tasks })).resolves.toEqual(largeScore);
  });

  it.each([
    null,
    { ...explanation, logit: 1 },
    { ...explanation, intercept: 'invalid' },
    { ...explanation, contributions: explanation.contributions.slice(1) },
    { ...explanation, contributions: [...explanation.contributions].reverse() },
    { ...explanation, contributions: [{ ...explanation.contributions[0], featureValue: -1 }, ...explanation.contributions.slice(1)] },
    { ...explanation, contributions: [{ ...explanation.contributions[0], contribution: Infinity }, ...explanation.contributions.slice(1)] },
  ])('keeps the core score if explanation is invalid %#', async (invalid) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ ...scoredWithExplanation, explanation: invalid }));
    await expect(client.predict(request)).resolves.toEqual({ ...scored, probability: 0.2637220822888594 });
  });

  it('omits explanation if the model version or probability cannot be verified', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json({ ...scoredWithExplanation, modelVersion: 'new-model' }))
      .mockResolvedValueOnce(Response.json({ ...scoredWithExplanation, probability: 0.4 }));
    await expect(client.predict(request)).resolves.toEqual({ ...scored, probability: 0.2637220822888594, modelVersion: 'new-model' });
    await expect(client.predict(request)).resolves.toEqual({ ...scored, probability: 0.4 });
  });

  it('omits explanation when the result is unscored', async () => {
    const unscored = {
      ...scored, status: 'missing_deadlines', probability: null, modelVersion: null,
      eligibleTaskCount: 0, openTasksMissingDeadline: 1,
    };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ ...unscored, explanation }));
    await expect(client.predict(request)).resolves.toEqual(unscored);
  });

  it('fails closed with a missing key or an HTTP remote endpoint', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    vi.stubEnv('AI_SERVICE_URL', 'http://risk.internal');
    await expect(client.predict(request)).rejects.toMatchObject({ status: 503 });
    vi.stubEnv('AI_SERVICE_URL', 'http://127.0.0.1:8001');
    vi.stubEnv('RISK_SERVICE_TOKEN', undefined);
    await expect(client.predict(request)).rejects.toMatchObject({ status: 503 });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('does not follow an upstream redirect', async () => {
    vi.stubEnv('AI_SERVICE_URL', 'http://127.0.0.1:8001');
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, {
      status: 302, headers: { Location: 'https://another.invalid' },
    }));
    await expect(client.predict(request)).rejects.toMatchObject({ status: 502 });
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ redirect: 'manual' }));
  });

  it('computes D from the Vietnam calendar at midnight', () => {
    expect(assessmentDateInVietnam(new Date('2026-11-18T16:59:59Z'))).toBe(
      '2026-11-18',
    );
    expect(assessmentDateInVietnam(new Date('2026-11-18T17:00:00Z'))).toBe(
      '2026-11-19',
    );
  });
});
