package com.jakubstanisz.loadstudio.engine;

import java.time.Duration;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.LongAdder;
import org.HdrHistogram.Histogram;
import org.HdrHistogram.Recorder;

public class MetricsCollector {

    private static final long HIGHEST_TRACKABLE_LATENCY_US = TimeUnit.MINUTES.toMicros(15);
    private static final int SIGNIFICANT_DIGITS = 3;
    private static final int FIRST_ERROR_STATUS = 400;

    private final Recorder successRecorder = new Recorder(HIGHEST_TRACKABLE_LATENCY_US, SIGNIFICANT_DIGITS);
    private final Recorder errorRecorder = new Recorder(HIGHEST_TRACKABLE_LATENCY_US, SIGNIFICANT_DIGITS);
    private final Map<Integer, LongAdder> statusCounts = new ConcurrentHashMap<>();
    private final Map<TransportError, LongAdder> errorCounts = new ConcurrentHashMap<>();
    private final LongAdder abortedCount = new LongAdder();

    private final Histogram totalLatencies = new Histogram(HIGHEST_TRACKABLE_LATENCY_US, SIGNIFICANT_DIGITS);
    private Histogram successInterval;
    private Histogram errorInterval;
    private long totalErrorCount;
    private long previousElapsedNanos;
    private int sequence;

    public void recordResponse(int statusCode, long latencyNanos) {
        statusCounts.computeIfAbsent(statusCode, ignored -> new LongAdder()).increment();
        Recorder recorder = statusCode < FIRST_ERROR_STATUS ? successRecorder : errorRecorder;
        recorder.recordValue(toTrackableMicros(latencyNanos));
    }

    public void recordError(TransportError error, long latencyNanos) {
        errorCounts.computeIfAbsent(error, ignored -> new LongAdder()).increment();
        errorRecorder.recordValue(toTrackableMicros(latencyNanos));
    }

    public void recordAborted() {
        abortedCount.increment();
    }

    public synchronized MetricsSnapshot collect(Duration elapsed) {
        successInterval = successRecorder.getIntervalHistogram(successInterval);
        errorInterval = errorRecorder.getIntervalHistogram(errorInterval);
        long successCount = successInterval.getTotalCount();
        long errorCount = errorInterval.getTotalCount();

        Histogram interval = successInterval.copy();
        interval.add(errorInterval);
        totalLatencies.add(interval);
        totalErrorCount += errorCount;

        long elapsedNanos = elapsed.toNanos();
        MetricsSample sample = new MetricsSample(
                ++sequence,
                elapsed.toMillis(),
                successCount + errorCount,
                successCount,
                errorCount,
                ratePerSecond(successCount + errorCount, elapsedNanos - previousElapsedNanos),
                percentile(interval, 50),
                percentile(interval, 95),
                percentile(interval, 99),
                maximum(interval));
        previousElapsedNanos = elapsedNanos;
        return new MetricsSnapshot(sample, totals(elapsed));
    }

    private MetricsTotals totals(Duration elapsed) {
        long requestCount = totalLatencies.getTotalCount();
        boolean empty = requestCount == 0;
        return new MetricsTotals(
                elapsed.toMillis(),
                requestCount,
                requestCount - totalErrorCount,
                totalErrorCount,
                abortedCount.sum(),
                ratePerSecond(requestCount, elapsed.toNanos()),
                empty ? null : totalLatencies.getMinValue(),
                empty ? null : Math.round(totalLatencies.getMean()),
                percentile(totalLatencies, 50),
                percentile(totalLatencies, 95),
                percentile(totalLatencies, 99),
                maximum(totalLatencies),
                toCounts(statusCounts),
                toCounts(errorCounts));
    }

    private static long toTrackableMicros(long latencyNanos) {
        return Math.clamp(TimeUnit.NANOSECONDS.toMicros(latencyNanos), 1, HIGHEST_TRACKABLE_LATENCY_US);
    }

    private static double ratePerSecond(long count, long nanos) {
        return nanos <= 0 ? 0 : count * (double) TimeUnit.SECONDS.toNanos(1) / nanos;
    }

    private static Long percentile(Histogram histogram, double percentile) {
        return histogram.getTotalCount() == 0 ? null : histogram.getValueAtPercentile(percentile);
    }

    private static Long maximum(Histogram histogram) {
        return histogram.getTotalCount() == 0 ? null : histogram.getMaxValue();
    }

    private static Map<String, Long> toCounts(Map<?, LongAdder> counters) {
        Map<String, Long> counts = new TreeMap<>();
        counters.forEach((key, counter) -> counts.put(key.toString(), counter.sum()));
        return counts;
    }
}
