package com.jakubstanisz.loadstudio.repository;

import com.jakubstanisz.loadstudio.engine.MetricsSample;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class RunSampleRepository {

    private static final String INSERT = """
            INSERT INTO run_samples (run_id, sequence, elapsed_ms, request_count, success_count, error_count,
                                     rps, p50_us, p95_us, p99_us, max_us)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """;
    private static final String SELECT = """
            SELECT sequence, elapsed_ms, request_count, success_count, error_count, rps, p50_us, p95_us, p99_us, max_us
            FROM run_samples
            WHERE run_id = ?
            ORDER BY sequence
            """;

    private final JdbcTemplate jdbcTemplate;

    public void saveAll(UUID runId, List<MetricsSample> samples) {
        List<Object[]> rows = samples.stream()
                .map(sample -> new Object[] {
                    runId, sample.sequence(), sample.elapsedMs(), sample.requestCount(), sample.successCount(),
                    sample.errorCount(), sample.rps(), sample.p50Us(), sample.p95Us(), sample.p99Us(), sample.maxUs()
                })
                .toList();
        jdbcTemplate.batchUpdate(INSERT, rows);
    }

    public List<MetricsSample> findByRunId(UUID runId) {
        return jdbcTemplate.query(SELECT, (row, index) -> toSample(row), runId);
    }

    private static MetricsSample toSample(ResultSet row) throws SQLException {
        return new MetricsSample(
                row.getInt("sequence"),
                row.getLong("elapsed_ms"),
                row.getLong("request_count"),
                row.getLong("success_count"),
                row.getLong("error_count"),
                row.getDouble("rps"),
                row.getObject("p50_us", Long.class),
                row.getObject("p95_us", Long.class),
                row.getObject("p99_us", Long.class),
                row.getObject("max_us", Long.class));
    }
}
