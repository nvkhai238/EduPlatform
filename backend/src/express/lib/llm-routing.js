// One independent balance per slot. Only configured chat credentials participate.
const failures = new Map();

function providers() {
  const e = process.env;
  const slots = {
    primary: [e.LLM_API_KEY || e.OPENAI_API_KEY, e.LLM_BASE_URL || 'https://api.openai.com/v1',
      e.LLM_MODEL || e.OPENAI_MODEL || 'gpt-4o-mini', e.LLM_REFILL],
    backup: [e.LLM_BACKUP_KEY, e.LLM_BACKUP_BASE_URL, e.LLM_BACKUP_MODEL, e.LLM_BACKUP_REFILL],
    groq: [e.GROQ_API_KEY, 'https://api.groq.com/openai/v1', e.LLM_GROQ_MODEL, e.LLM_GROQ_REFILL],
    kimi: [e.LLM_BACKUP_KEY_KIMI, e.LLM_KIMI_BASE_URL, e.LLM_KIMI_MODEL, e.LLM_KIMI_REFILL],
  };
  const order = new Set((e.LLM_ORDER || 'kimi,primary,backup,groq').split(',').map(s => s.trim()));
  const result = [];
  for (const id of order) {
    if (!Object.hasOwn(slots, id)) continue;
    const [key, base, model, refill] = slots[id];
    if (!key || !base || !model) continue;
    const url = base.replace(/\/+$/, '');
    if (result.some(p => p.key === key && p.url === url && p.model === model)) continue;
    result.push({ id, key, url, model, refill });
  }
  return result;
}

function failureFor(provider) {
  const failure = failures.get(provider.id);
  if (!failure || failure.key !== provider.key || failure.until <= Date.now()) return null;
  return failure;
}

function providerStatus() {
  return providers().map(p => {
    const failure = failureFor(p);
    return {
      id: p.id, model: p.model, state: failure?.state || 'ready',
      retryAt: Number.isFinite(failure?.until) ? new Date(failure.until).toISOString() : null,
      review: failure?.state === 'exhausted' && p.refill === 'manual',
    };
  });
}

function providerError(status, details) {
  const error = new Error('LLM_HTTP_' + status);
  // Never include upstream text (possibly containing credentials or prompts) in logs.
  if (status === 402 || /insufficient[_ ](?:quota|balance|credits?|funds)|credit balance is too low|out of credits|billing_hard_limit_reached|余额不足/i.test(details)) {
    error.state = 'exhausted';
  } else if ([401, 403, 404].includes(status)) error.state = 'denied';
  else if (status === 429 || status === 408 || status >= 500) error.state = 'temporary';
  error.httpStatus = status;
  return error;
}

function retryTime(state, refill) {
  const now = Date.now();
  if (state !== 'exhausted') return now + (state === 'denied' ? 300000 : 60000);
  if (refill === 'manual') return Infinity;
  if (refill === 'monthly') {
    const date = new Date(now);
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
  }
  return now + 3600000;
}

async function withFallback(run, signal, hasOutput = () => false) {
  let lastError;
  const chain = providers();
  for (const provider of chain) {
    signal?.throwIfAborted();
    if (failureFor(provider)) continue;
    try {
      return await run(provider);
    } catch (error) {
      if (signal?.aborted) throw error;
      const state = error.state || (error.name === 'TimeoutError' || error.cause?.code ? 'temporary' : null);
      // This provider refused this request (too long, unsupported field); another may accept it, so do not pause the slot.
      if (!state && [400, 413, 422].includes(error.httpStatus) && !hasOutput()) {
        console.warn('[AI]', provider.id, provider.model, 'rejected the request:', error.message);
        lastError = error;
        continue;
      }
      // With a single server, keep the existing immediate retry on transient upstream failures.
      if (!state || (chain.length === 1 && state === 'temporary' && error.httpStatus >= 500)) throw error;
      const until = retryTime(state, provider.refill);
      failures.set(provider.id, { key: provider.key, state, until });
      console.warn('[AI]', provider.id, provider.model, state,
        until === Infinity ? 'Hết tiền, không tự gia hạn. Kiểm tra để nạp lại hoặc xóa key.' : 'Retry ' + new Date(until).toISOString());
      if (hasOutput()) throw error;
      lastError = error;
    }
  }
  throw lastError || new Error('LLM_UNAVAILABLE');
}

module.exports = { providers, providerStatus, providerError, withFallback };
