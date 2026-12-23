CREATE TABLE load_tests (
    id                 uuid PRIMARY KEY,
    name               varchar(120)  NOT NULL,
    target_url         varchar(2048) NOT NULL,
    http_method        varchar(10)   NOT NULL,
    headers            jsonb         NOT NULL DEFAULT '{}',
    body               text,
    concurrency        integer       NOT NULL,
    request_timeout_ms integer       NOT NULL,
    duration_seconds   integer,
    total_requests     bigint,
    created_at         timestamptz   NOT NULL,
    updated_at         timestamptz   NOT NULL,
    CONSTRAINT load_tests_single_limit CHECK (num_nonnulls(duration_seconds, total_requests) = 1)
);

CREATE INDEX load_tests_created_at_idx ON load_tests (created_at DESC);
