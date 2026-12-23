CREATE TABLE test_runs (
    id                 uuid PRIMARY KEY,
    load_test_id       uuid REFERENCES load_tests (id) ON DELETE SET NULL,
    name               varchar(120)     NOT NULL,
    target_url         varchar(2048)    NOT NULL,
    http_method        varchar(10)      NOT NULL,
    headers            jsonb            NOT NULL DEFAULT '{}',
    body               text,
    concurrency        integer          NOT NULL,
    request_timeout_ms integer          NOT NULL,
    duration_seconds   integer,
    total_requests     bigint,
    status             varchar(16)      NOT NULL,
    failure_reason     varchar(500),
    started_at         timestamptz      NOT NULL,
    finished_at        timestamptz,
    elapsed_ms         bigint           NOT NULL DEFAULT 0,
    request_count      bigint           NOT NULL DEFAULT 0,
    success_count      bigint           NOT NULL DEFAULT 0,
    error_count        bigint           NOT NULL DEFAULT 0,
    aborted_count      bigint           NOT NULL DEFAULT 0,
    average_rps        double precision NOT NULL DEFAULT 0,
    latency_min_us     bigint,
    latency_mean_us    bigint,
    latency_p50_us     bigint,
    latency_p95_us     bigint,
    latency_p99_us     bigint,
    latency_max_us     bigint,
    status_counts      jsonb            NOT NULL DEFAULT '{}',
    error_counts       jsonb            NOT NULL DEFAULT '{}',
    CONSTRAINT test_runs_status_known CHECK (status IN ('RUNNING', 'COMPLETED', 'CANCELLED', 'FAILED'))
);

CREATE INDEX test_runs_started_at_idx ON test_runs (started_at DESC);
CREATE INDEX test_runs_status_started_at_idx ON test_runs (status, started_at DESC);
CREATE INDEX test_runs_load_test_started_at_idx ON test_runs (load_test_id, started_at DESC);
