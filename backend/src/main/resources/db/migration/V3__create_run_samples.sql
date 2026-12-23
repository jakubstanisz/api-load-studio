CREATE TABLE run_samples (
    run_id        uuid             NOT NULL REFERENCES test_runs (id) ON DELETE CASCADE,
    sequence      integer          NOT NULL,
    elapsed_ms    bigint           NOT NULL,
    request_count bigint           NOT NULL,
    success_count bigint           NOT NULL,
    error_count   bigint           NOT NULL,
    rps           double precision NOT NULL,
    p50_us        bigint,
    p95_us        bigint,
    p99_us        bigint,
    max_us        bigint,
    PRIMARY KEY (run_id, sequence)
);
