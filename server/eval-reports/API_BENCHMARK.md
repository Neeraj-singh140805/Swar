# SWAR Local API Latency Benchmark

- **Generated At:** 2026-12-18T19:05:38.938Z
- **Runtime:** Node v25.9.0 on darwin/arm64 (localhost HTTP loopback)
- **Storage Mode During Run:** Isolated local temp JSON (no DATABASE_URL configured)

| Endpoint | Method | Load | Failures | Avg (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Max (ms) | Throughput (req/s) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/api/health` | `GET` | 100 total @ concurrency 10 | 0 | 1.47 | 1.22 | 3.52 | 6.01 | 6.59 | 6500.24 |
| `/api/musicians?genre=Sufi` | `GET` | 100 total @ concurrency 10 | 0 | 1.16 | 0.95 | 1.98 | 2.02 | 2.07 | 8452.88 |
| `/api/musicians/filter-options` | `GET` | 100 total @ concurrency 10 | 0 | 0.92 | 0.89 | 1.13 | 1.14 | 1.14 | 10309.06 |
| `/api/musicians/explore/bench_vocalist` | `GET` | 100 total @ concurrency 10 | 0 | 0.8 | 0.76 | 1.02 | 1.11 | 1.14 | 12147.1 |
| `/api/collaborations/requests` | `GET` | 100 total @ concurrency 10 | 0 | 1.11 | 1.07 | 1.47 | 1.57 | 1.6 | 8845.68 |
