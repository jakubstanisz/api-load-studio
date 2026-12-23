package com.jakubstanisz.loadstudio.engine;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.entry;
import static org.assertj.core.api.Assertions.within;

import java.time.Duration;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.stream.IntStream;
import java.util.stream.LongStream;
import org.assertj.core.data.Percentage;
import org.junit.jupiter.api.Test;

class MetricsCollectorTest {

    private final MetricsCollector collector = new MetricsCollector();

    @Test
    void calculatesPercentilesWithinHistogramPrecision() {
        LongStream.rangeClosed(1, 100_000).forEach(micros -> collector.recordResponse(200, micros * 1_000));

        MetricsTotals totals = collector.collect(Duration.ofSeconds(1)).totals();

        Percentage precision = Percentage.withPercentage(0.1);
        assertThat(totals.p50Us()).isCloseTo(50_000L, precision);
        assertThat(totals.p95Us()).isCloseTo(95_000L, precision);
        assertThat(totals.p99Us()).isCloseTo(99_000L, precision);
        assertThat(totals.maxUs()).isCloseTo(100_000L, precision);
        assertThat(totals.meanUs()).isCloseTo(50_000L, precision);
        assertThat(totals.minUs()).isEqualTo(1);
    }

    @Test
    void separatesIntervalFromCumulativeMetrics() {
        recordResponses(200, 10, 10);
        collector.collect(Duration.ofSeconds(1));
        recordResponses(200, 30, 100);

        MetricsSnapshot snapshot = collector.collect(Duration.ofSeconds(3));

        assertThat(snapshot.sample().sequence()).isEqualTo(2);
        assertThat(snapshot.sample().requestCount()).isEqualTo(30);
        assertThat(snapshot.sample().rps()).isCloseTo(15, within(0.001));
        assertThat(snapshot.totals().requestCount()).isEqualTo(40);
        assertThat(snapshot.totals().rps()).isCloseTo(40 / 3.0, within(0.001));
        assertThat(snapshot.totals().minUs()).isCloseTo(10_000L, Percentage.withPercentage(0.1));
    }

    @Test
    void classifiesResponsesAndTransportErrors() {
        List.of(200, 204, 302, 404, 500, 500).forEach(status -> collector.recordResponse(status, 1_000_000));
        collector.recordError(TransportError.TIMEOUT, 1_000_000);
        collector.recordAborted();

        MetricsTotals totals = collector.collect(Duration.ofSeconds(1)).totals();

        assertThat(totals.successCount()).isEqualTo(3);
        assertThat(totals.errorCount()).isEqualTo(4);
        assertThat(totals.abortedCount()).isEqualTo(1);
        assertThat(totals.requestCount()).isEqualTo(7);
        assertThat(totals.statusCounts()).containsEntry("500", 2L).containsEntry("302", 1L);
        assertThat(totals.errorCounts()).containsExactly(entry("TIMEOUT", 1L));
    }

    @Test
    void reportsNoLatencyForEmptyInterval() {
        MetricsSample sample = collector.collect(Duration.ofSeconds(1)).sample();

        assertThat(sample.requestCount()).isZero();
        assertThat(sample.rps()).isZero();
        assertThat(sample.p99Us()).isNull();
        assertThat(sample.maxUs()).isNull();
    }

    @Test
    void clampsLatencyAboveTrackableRange() {
        collector.recordResponse(200, TimeUnit.HOURS.toNanos(2));

        assertThat(collector.collect(Duration.ofSeconds(1)).totals().requestCount()).isEqualTo(1);
    }

    @Test
    void losesNoRecordingsUnderConcurrency() throws InterruptedException {
        int writers = 50;
        int recordingsPerWriter = 10_000;
        long sampledRequests = 0;
        ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
        IntStream.range(0, writers).forEach(writer -> executor.submit(() ->
                recordResponses(writer % 2 == 0 ? 200 : 500, recordingsPerWriter, 5)));
        executor.shutdown();

        int second = 0;
        while (!executor.awaitTermination(5, TimeUnit.MILLISECONDS)) {
            sampledRequests += collector.collect(Duration.ofSeconds(++second)).sample().requestCount();
        }
        MetricsSnapshot last = collector.collect(Duration.ofSeconds(++second));
        sampledRequests += last.sample().requestCount();

        long expected = (long) writers * recordingsPerWriter;
        assertThat(sampledRequests).isEqualTo(expected);
        assertThat(last.totals().requestCount()).isEqualTo(expected);
        assertThat(last.totals().successCount()).isEqualTo(expected / 2);
        assertThat(last.totals().statusCounts().values().stream().mapToLong(Long::longValue).sum()).isEqualTo(expected);
    }

    private void recordResponses(int status, int count, int latencyMs) {
        IntStream.range(0, count)
                .forEach(ignored -> collector.recordResponse(status, TimeUnit.MILLISECONDS.toNanos(latencyMs)));
    }
}
