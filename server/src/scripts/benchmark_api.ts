import http from 'http';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { performance } from 'perf_hooks';

// Load server environment (required secrets) and isolate benchmark storage from live data
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const tempDataFile = path.join('/tmp', `swar-benchmark-${Date.now()}.json`);
process.env.SWAR_DATA_FILE = tempDataFile;
process.env.NODE_ENV = 'test';

interface EndpointBenchmarkResult {
  name: string;
  method: string;
  path: string;
  loadPattern: string;
  requests: number;
  concurrency: number;
  failures: number;
  minMs: number;
  avgMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;
  throughputRps: number;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

function round(n: number): number {
  return Number(n.toFixed(2));
}

async function sendRequest(
  baseUrl: string,
  method: string,
  reqPath: string,
  token?: string,
  body?: unknown
): Promise<{ statusCode: number; durationMs: number }> {
  const payload = body !== undefined ? JSON.stringify(body) : undefined;
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (payload) {
    headers['Content-Type'] = 'application/json';
    headers['Content-Length'] = Buffer.byteLength(payload).toString();
  }

  const url = new URL(reqPath, baseUrl);
  const start = performance.now();

  return new Promise((resolve, reject) => {
    const req = http.request(
      url,
      { method, headers },
      (res) => {
        res.resume();
        res.on('end', () => {
          resolve({ statusCode: res.statusCode || 0, durationMs: performance.now() - start });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function measureEndpoint(
  baseUrl: string,
  name: string,
  method: string,
  reqPath: string,
  requests: number,
  concurrency: number,
  token?: string
): Promise<EndpointBenchmarkResult> {
  const latencies: number[] = [];
  let failures = 0;
  let nextIdx = 0;

  const totalStart = performance.now();

  async function worker() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= requests) break;
      try {
        const res = await sendRequest(baseUrl, method, reqPath, token);
        latencies.push(res.durationMs);
        if (res.statusCode < 200 || res.statusCode >= 300) failures++;
      } catch {
        failures++;
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const totalElapsedSec = (performance.now() - totalStart) / 1000;
  const sorted = [...latencies].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);

  return {
    name,
    method,
    path: reqPath,
    loadPattern: concurrency === 1 ? `${requests} sequential` : `${requests} total @ concurrency ${concurrency}`,
    requests,
    concurrency,
    failures,
    minMs: round(sorted[0] || 0),
    avgMs: round(sorted.length ? sum / sorted.length : 0),
    p50Ms: round(percentile(sorted, 50)),
    p95Ms: round(percentile(sorted, 95)),
    p99Ms: round(percentile(sorted, 99)),
    maxMs: round(sorted[sorted.length - 1] || 0),
    throughputRps: round(totalElapsedSec > 0 ? requests / totalElapsedSec : 0)
  };
}

async function main() {
  const { default: app } = await import('../server');
  const { db } = await import('../db/database');
  const { generateToken } = await import('../middleware/auth.middleware');

  // Seed 2 real-shaped records into isolated benchmark temp store
  const { user: benchUser } = await db.createUserAsync(
    {
      id: 'bench-user-1',
      email: 'bench1@example.com',
      fullName: 'Benchmark Vocalist',
      username: 'bench_vocalist',
      role: 'USER',
      country: 'India',
      city: 'Mumbai',
      createdAt: new Date().toISOString()
    },
    { primaryProfession: 'Vocalist', genres: ['Sufi', 'Indie'], skills: ['Vocals'] }
  );
  const { user: benchUser2 } = await db.createUserAsync(
    {
      id: 'bench-user-2',
      email: 'bench2@example.com',
      fullName: 'Benchmark Guitarist',
      username: 'bench_guitar',
      role: 'USER',
      country: 'India',
      city: 'Delhi',
      createdAt: new Date().toISOString()
    },
    { primaryProfession: 'Guitarist', genres: ['Rock', 'Folk'], skills: ['Acoustic Guitar'] }
  );
  await db.createCollabRequestAsync({
    senderId: benchUser.id,
    recipientId: benchUser2.id,
    projectTitle: 'Benchmark Track',
    projectConcept: 'Acoustic benchmark collaboration',
    targetGenre: 'Sufi',
    roleRequested: 'Guitarist',
    collaborationType: 'REMOTE'
  });

  const token = generateToken(benchUser);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // Warm up routes cleanly
    await sendRequest(baseUrl, 'GET', '/api/health');
    await sendRequest(baseUrl, 'GET', '/api/musicians');
    await sendRequest(baseUrl, 'GET', '/api/collaborations/requests', token);

    const results: EndpointBenchmarkResult[] = [
      await measureEndpoint(baseUrl, 'Healthcheck', 'GET', '/api/health', 100, 10),
      await measureEndpoint(baseUrl, 'Musician Directory Search', 'GET', '/api/musicians?genre=Sufi', 100, 10),
      await measureEndpoint(baseUrl, 'Filter Options', 'GET', '/api/musicians/filter-options', 100, 10),
      await measureEndpoint(baseUrl, 'Profile Lookup by Username', 'GET', '/api/musicians/explore/bench_vocalist', 100, 10),
      await measureEndpoint(baseUrl, 'Authenticated Collab Requests', 'GET', '/api/collaborations/requests', 100, 10, token)
    ];

    const generatedAt = new Date().toISOString();
    const storageMode = process.env.DATABASE_URL ? 'PostgreSQL (Prisma)' : 'Isolated local temp JSON (no DATABASE_URL configured)';

    const reportPayload = {
      generatedAt,
      environment: {
        nodeVersion: process.version,
        platform: `${process.platform}/${process.arch}`,
        storageMode,
        baseUrl
      },
      results
    };

    const mdLines: string[] = [
      '# SWAR Local API Latency Benchmark',
      '',
      `- **Generated At:** ${generatedAt}`,
      `- **Runtime:** Node ${process.version} on ${process.platform}/${process.arch} (localhost HTTP loopback)`,
      `- **Storage Mode During Run:** ${storageMode}`,
      '',
      '| Endpoint | Method | Load | Failures | Avg (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Max (ms) | Throughput (req/s) |',
      '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
    ];

    for (const r of results) {
      mdLines.push(
        `| \`${r.path}\` | \`${r.method}\` | ${r.loadPattern} | ${r.failures} | ${r.avgMs} | ${r.p50Ms} | ${r.p95Ms} | ${r.p99Ms} | ${r.maxMs} | ${r.throughputRps} |`
      );
    }

    const outDir = path.resolve(__dirname, '../../eval-reports');
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'api-benchmark.json'), JSON.stringify(reportPayload, null, 2), 'utf-8');
    fs.writeFileSync(path.join(outDir, 'API_BENCHMARK.md'), mdLines.join('\n') + '\n', 'utf-8');

    console.log(mdLines.join('\n'));
  } finally {
    server.close();
    try {
      if (fs.existsSync(tempDataFile)) fs.unlinkSync(tempDataFile);
    } catch {}
  }
}

main().catch((err) => {
  console.error('❌ API benchmark failed:', err);
  process.exit(1);
});
