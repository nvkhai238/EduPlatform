import type { CodeTest } from "@/lib/types";

export type TestResult = { passed: boolean; actual: string };

// Each test runs the whole program again, so one test cannot change what the next one sees.
const WORKER = `
const show = (v) => { try { return JSON.stringify(v) ?? String(v); } catch { return String(v); } };
const same = (a, b) => a === b || Boolean(a && b && typeof a === "object" && typeof b === "object"
  && Array.isArray(a) === Array.isArray(b)
  && Object.keys(a).length === Object.keys(b).length
  && Object.keys(a).every((k) => same(a[k], b[k])));
self.onmessage = async ({ data: { code, tests } }) => {
  for (const { call, expected } of tests) {
    try {
      const value = await new Function(code + "\\n;return (" + call + "\\n);")();
      self.postMessage({ passed: same(value, expected), actual: show(value) });
    } catch (error) {
      self.postMessage({ passed: false, actual: String(error) });
    }
  }
};`;

/**
 * Runs the learner's own code in a worker of their own browser: no page access, and an endless loop is
 * stopped. The server never executes submissions.
 */
export function runTests(code: string, tests: CodeTest[], timeoutMs = 3000): Promise<TestResult[]> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" }));
    const worker = new Worker(url);
    const results: TestResult[] = [];
    const finish = (reason?: string) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(tests.map((_, i) => results[i] || { passed: false, actual: reason || "" }));
    };
    const timer = setTimeout(() => finish(`Timeout (${timeoutMs / 1000}s)`), timeoutMs);
    worker.onmessage = ({ data }: MessageEvent<TestResult>) => {
      results.push(data);
      if (results.length === tests.length) finish();
    };
    worker.onerror = (event) => finish(event.message);
    worker.postMessage({ code, tests });
  });
}
