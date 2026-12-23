# API Load & Latency Studio

[![CI](https://github.com/jakubstanisz/api-load-studio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jakubstanisz/api-load-studio/actions/workflows/ci.yml)

Configure an HTTP load test, run it on Java virtual threads, and watch throughput and latency percentiles live. Finished runs stay in the history, where you can compare and export them.

![Demo test from start to finish, with throughput, latency percentiles and status codes updating live](docs/images/demo.gif)

*The 30-second demo test, played about four times faster.*

- Load tests limited by time or by number of requests, with up to 1,000 virtual users
- Live requests per second, p50, p95, p99 and status codes over Server-Sent Events
- Run history with search, comparison of two runs, and JSON and CSV export
- A built-in demo endpoint, so you can try everything without another service

## Quick start

You need Docker with Compose v2.

```bash
docker compose up --build --detach --wait
```

| Address | What it serves |
|---|---|
| http://localhost:3000 | Application |
| http://localhost:8080/swagger-ui.html | API documentation |

The stack starts with local default values. To change them, copy `.env.example` to `.env` and edit it before the first start. PostgreSQL applies the database name, user and password only when it creates its volume.

`docker compose down` stops the stack and keeps the history. `docker compose down --volumes` also deletes the history.

### Try the demo

1. Open http://localhost:3000 and select **Run the demo**.
2. Watch the metrics update every second. **Cancel run** stops the test and keeps its partial results.
3. Under **Saved tests**, open **Demo endpoint**. Change `delayMs=40` to `delayMs=120` in the target URL, then select **Save and run**.
4. Open **History**, select both runs and choose **Compare selected**.
5. Export a run as CSV (one row per second) or JSON (the complete result).

The demo endpoint is `/api/demo/simulate`. It accepts `delayMs`, `jitterMs` and `errorRate`, a fraction from 0 to 1.

The backend sends the requests, so `localhost` in a target URL means the backend itself. In Docker, that is the backend container and not your computer.

## Screenshots

Comparison of two runs, judged for each metric:

![Comparison of two runs with the change of each metric, overlaid charts and both latency spreads](docs/images/comparison.png)

Run history on a phone:

<img src="docs/images/history-mobile.png" alt="Run history as cards on a phone" width="320">

## Architecture

```mermaid
flowchart LR
    browser[Browser<br/>React] -->|HTTP and SSE| nginx[Nginx<br/>static files and proxy]
    nginx -->|"/api"| api
    subgraph backend[Spring Boot]
        api[Controllers] --> services[Services]
        services --> engine[Load engine<br/>virtual threads]
        engine -->|samples and result| services
    end
    services --> db[(PostgreSQL)]
    engine -->|HTTP/1.1| target[Allowed target]
```

### Data flow of a run

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Backend
    participant E as Load engine
    participant D as PostgreSQL
    B->>S: POST /api/load-tests/{id}/runs
    S->>D: Save run with a copy of its configuration
    S->>E: Start virtual users
    S-->>B: 201 with the run
    B->>S: GET /api/runs/{id}/stream
    S-->>B: snapshot
    loop Every second
        E->>S: Sample and totals
        S-->>B: metrics
    end
    E->>S: Final result
    S->>D: Save totals and samples
    S-->>B: completed
```

A client that reconnects gets a new `snapshot` with all samples so far, so it never has gaps to fill.

### Repository layout

| Path | Contents |
|---|---|
| `backend/` | Java 25, Spring Boot 4, Gradle, Flyway |
| `backend/.../engine/` | Load engine and metrics, independent of the web and database layers |
| `frontend/` | React, TypeScript, Vite, Tailwind CSS, Recharts |
| `scripts/smoke-test.sh` | Runs a real test against a started stack |
| `.github/workflows/ci.yml` | Builds, tests and the Docker smoke test |

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `ALLOWED_TARGET_HOSTS` | `localhost,127.0.0.1,backend` | Hosts that tests may call, as `host` or `host:port` |
| `MAX_ACTIVE_RUNS` | `1` | Runs allowed at the same time |
| `MAX_CONCURRENCY` | `1000` | Most virtual users in one test |
| `MAX_DURATION_SECONDS` | `600` | Longest run, also for tests limited by requests |
| `MAX_TOTAL_REQUESTS` | `1000000` | Most requests in one test |
| `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` | local values | PostgreSQL database and login |
| `BACKEND_PORT`, `FRONTEND_PORT` | `8080`, `3000` | Ports on your computer |

To test a service that runs on your computer, add `host.docker.internal` to `ALLOWED_TARGET_HOSTS` and use that name in the target URL. This name works in Docker Desktop.

## Development

You need JDK 25, Node.js 26 and a running Docker engine. Stop the Compose stack first, because development uses the same ports. This starts the backend with a disposable PostgreSQL container:

```bash
cd backend && ./gradlew bootTestRun
```

Start the frontend in a second terminal. It serves http://localhost:3000 and forwards `/api` to the backend.

```bash
cd frontend && npm ci && npm run dev
```

Run all checks:

```bash
cd backend && ./gradlew build
```

```bash
cd frontend && npm run lint && npm test && npm run build
```

With the Docker stack running, `./scripts/smoke-test.sh` checks it from end to end. The script needs `curl` and `jq`.

## How results are measured

- **Closed load model.** Each virtual user is one virtual thread that sends its next request after the previous one ends.
- **Percentiles come from histograms.** HdrHistogram records every response in microseconds with three significant digits. Percentiles are never averaged. Charts show each second, and the summary covers the whole run.
- **Latency covers the full response**, including its body.
- **Success means status 2xx or 3xx.** Redirects are not followed. Status 4xx, 5xx, timeouts and connection errors count as failed.
- **Requests interrupted at the end of a run** are counted as aborted, not failed.
- **Charts show full seconds only.** The last, shorter interval of a run is left out of the charts. Totals, the values table and exports include it.

## Limitations

- **Coordinated omission.** In a closed model, a slow target also receives fewer requests. The slowest percentiles can therefore look better than they would under a constant arrival rate.
- **The demo is not a benchmark.** The demo endpoint shares its process and CPU with the load engine.
- **One backend instance.** Live runs are held in memory. If the backend crashes, the active run is marked as failed and its samples are lost. A normal shutdown cancels the run and saves its partial results.

## Security

- **The application has no login.** Compose publishes its ports on `127.0.0.1` only. Do not expose it to a network you do not trust.
- **Targets must be on the allowlist.** Link-local addresses such as `169.254.169.254` are always blocked, and proxies and redirects are not used. An allowed name that changes its DNS address between the check and the request remains a risk, so allow only hosts you control.
- **Saved tests keep header values as plain text**, because the test needs them. Run history and exports mask sensitive headers such as `Authorization`. Secrets in a URL or request body are not masked.
- Test only systems that you own or have permission to test.

## License

Released under the [MIT License](LICENSE).
