import { Agent, request } from 'node:http';

const REQUEST_DEADLINE_MS = 5_000;
const MAX_RESPONSE_BYTES = 4_096;
const BUCKETS_PER_MS = 10;

export function createTransport(port, concurrency) {
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new RangeError('Expected a loopback server port between 1 and 65535');
  }
  if (!Number.isSafeInteger(concurrency) || concurrency < 1) {
    throw new RangeError('Expected a positive HTTP concurrency');
  }

  const agent = new Agent({ keepAlive: true, maxSockets: concurrency, maxFreeSockets: concurrency });
  const histogram = new Uint32Array(REQUEST_DEADLINE_MS * BUCKETS_PER_MS + 1);
  let inFlight = 0;
  let maxInFlight = 0;
  let posted = 0;
  let errors = 0;
  let maxMs = 0;
  let active = false;
  let closed = false;

  async function sendBatch(results) {
    if (closed) throw new Error('Result transport is closed');
    if (active) throw new Error('Result transport already has an active batch');
    active = true;
    let next = 0;
    let failure;

    async function runWorker() {
      while (!failure && !closed && next < results.length) {
        const result = results[next++];
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        try {
          const elapsedMs = await postResult(agent, port, result);
          const bucket = Math.min(histogram.length - 1, Math.ceil(elapsedMs * BUCKETS_PER_MS));
          histogram[bucket]++;
          maxMs = Math.max(maxMs, elapsedMs);
          posted++;
        } catch (error) {
          errors++;
          failure ??= error;
        } finally {
          inFlight--;
        }
      }
    }

    try {
      await Promise.all(Array.from({ length: Math.min(concurrency, results.length) }, runWorker));
      if (failure) throw failure;
      if (next < results.length) throw new Error('Result transport closed before the batch finished');
    } finally {
      active = false;
    }
  }

  function percentile(fraction) {
    if (!posted) return 0;
    const rank = Math.ceil(fraction * posted);
    let count = 0;
    for (let bucket = 0; bucket < histogram.length; bucket++) {
      count += histogram[bucket];
      if (count >= rank) return Math.min(maxMs, bucket / BUCKETS_PER_MS);
    }
    return maxMs;
  }

  return {
    sendBatch,
    snapshot() {
      return {
        posted, errors, maxInFlight, p50Ms: percentile(0.50), p95Ms: percentile(0.95), p99Ms: percentile(0.99), maxMs,
      };
    },
    close() {
      closed = true;
      agent.destroy();
    },
  };
}

function postResult(agent, port, result) {
  const { player, mode, number } = result;
  const body = JSON.stringify(result);
  return new Promise((resolve, reject) => {
    const startedAt = performance.now();
    const stream = request({
      host: '127.0.0.1', port, agent, method: 'POST', path: '/api/results',
      headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) },
    }, (response) => {
      let bytes = 0;
      let data = '';
      response.on('data', (chunk) => {
        bytes += chunk.length;
        if (bytes > MAX_RESPONSE_BYTES) {
          abort(new Error('POST /api/results returned an oversized response'));
          return;
        }
        data += chunk;
      });
      response.once('error', fail);
      response.once('end', () => {
        const elapsedMs = performance.now() - startedAt;
        clearTimeout(deadline);
        if (response.statusCode !== 200) {
          reject(new Error(`POST /api/results returned HTTP ${response.statusCode}`));
          return;
        }
        try {
          const saved = JSON.parse(data);
          if (saved?.player !== player.toLowerCase() || saved.mode !== mode || saved.number !== number
              || saved.updated !== true || saved.score !== 1200 || saved.stars !== 3) {
            throw new Error(`POST /api/results returned an unexpected result for ${mode} ${number}`);
          }
          resolve(elapsedMs);
        } catch (error) {
          reject(error);
        }
      });
    });
    const deadline = setTimeout(() => {
      abort(new Error(`POST /api/results timed out after ${REQUEST_DEADLINE_MS} ms`));
    }, REQUEST_DEADLINE_MS);
    deadline.unref();
    stream.once('error', fail);
    stream.end(body);

    function fail(error) {
      clearTimeout(deadline);
      reject(error);
    }

    function abort(error) {
      stream.destroy();
      fail(error);
    }
  });
}
