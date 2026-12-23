package com.jakubstanisz.loadstudio.engine;

import java.net.http.HttpClient;
import java.net.http.HttpClient.Redirect;
import java.net.http.HttpClient.Version;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.stream.IntStream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

class LoadTestRun implements Runnable, RunHandle {

    private static final Logger log = LoggerFactory.getLogger(LoadTestRun.class);
    private static final long SAMPLE_INTERVAL_NANOS = TimeUnit.SECONDS.toNanos(1);
    private static final Duration MAX_DRAIN_TIME = Duration.ofSeconds(5);

    private final RunSpec spec;
    private final RunListener listener;
    private final RunControl control;
    private final MetricsCollector metrics = new MetricsCollector();
    private final CountDownLatch cancelled = new CountDownLatch(1);
    private final CountDownLatch terminated = new CountDownLatch(1);
    private final CountDownLatch activeUsers;
    private volatile List<Thread> users = List.of();
    private long startedAt;

    LoadTestRun(RunSpec spec, RunListener listener) {
        this.spec = spec;
        this.listener = listener;
        this.control = new RunControl(spec.requestLimit());
        this.activeUsers = new CountDownLatch(spec.concurrency());
    }

    @Override
    public void cancel() {
        cancelled.countDown();
        abortUsers();
    }

    @Override
    public boolean awaitTermination(Duration timeout) throws InterruptedException {
        return terminated.await(timeout.toNanos(), TimeUnit.NANOSECONDS);
    }

    @Override
    public void run() {
        MetricsTotals totals = MetricsTotals.empty();
        RunOutcome outcome = RunOutcome.FAILED;
        String failureReason = null;
        try {
            totals = execute();
            outcome = cancelled.getCount() == 0 ? RunOutcome.CANCELLED : RunOutcome.COMPLETED;
        } catch (Exception exception) {
            log.error("Load test run failed", exception);
            failureReason = exception.toString();
        } finally {
            finish(outcome, totals, failureReason);
        }
    }

    private void finish(RunOutcome outcome, MetricsTotals totals, String failureReason) {
        try {
            listener.onFinished(outcome, totals, failureReason);
        } catch (RuntimeException exception) {
            log.error("Run listener failed to handle the final result", exception);
        } finally {
            terminated.countDown();
        }
    }

    private MetricsTotals execute() throws InterruptedException {
        ExecutorService clientExecutor = Executors.newVirtualThreadPerTaskExecutor();
        HttpClient client = createClient(clientExecutor);
        try {
            HttpRequest request = createRequest();
            startedAt = System.nanoTime();
            startUsers(client, request);
            sampleUntilUsersFinish();
            return emitSample();
        } finally {
            abortUsers();
            client.shutdownNow();
            clientExecutor.shutdownNow();
        }
    }

    private void startUsers(HttpClient client, HttpRequest request) {
        Runnable user = new VirtualUser(client, request, spec.requestTimeout(), control, metrics);
        Runnable trackedUser = () -> {
            try {
                user.run();
            } finally {
                activeUsers.countDown();
            }
        };
        users = IntStream.range(0, spec.concurrency())
                .mapToObj(index -> Thread.ofVirtual().name("virtual-user-" + index).unstarted(trackedUser))
                .toList();
        users.forEach(Thread::start);
        if (control.isAborting()) {
            abortUsers();
        }
    }

    private void sampleUntilUsersFinish() throws InterruptedException {
        long nextSample = SAMPLE_INTERVAL_NANOS;
        long nextLimit = spec.timeLimit().toNanos();
        boolean draining = false;
        while (!activeUsers.await(Math.min(nextSample, nextLimit) - elapsedNanos(), TimeUnit.NANOSECONDS)) {
            if (elapsedNanos() >= nextSample) {
                emitSample();
                nextSample += SAMPLE_INTERVAL_NANOS;
            }
            if (elapsedNanos() >= nextLimit) {
                if (draining) {
                    abortUsers();
                    nextLimit = Long.MAX_VALUE;
                } else {
                    control.stopIssuingRequests();
                    draining = true;
                    nextLimit = elapsedNanos() + drainTime().toNanos();
                }
            }
        }
    }

    private MetricsTotals emitSample() {
        MetricsSnapshot snapshot = metrics.collect(Duration.ofNanos(elapsedNanos()));
        listener.onSample(snapshot);
        return snapshot.totals();
    }

    private void abortUsers() {
        control.abortInFlightRequests();
        users.forEach(Thread::interrupt);
    }

    private long elapsedNanos() {
        return System.nanoTime() - startedAt;
    }

    private Duration drainTime() {
        return spec.requestTimeout().compareTo(MAX_DRAIN_TIME) < 0 ? spec.requestTimeout() : MAX_DRAIN_TIME;
    }

    private HttpClient createClient(ExecutorService executor) {
        return HttpClient.newBuilder()
                .version(Version.HTTP_1_1)
                .followRedirects(Redirect.NEVER)
                .proxy(HttpClient.Builder.NO_PROXY)
                .connectTimeout(spec.requestTimeout())
                .executor(executor)
                .build();
    }

    private HttpRequest createRequest() {
        HttpRequest.Builder builder = HttpRequest.newBuilder(spec.targetUrl())
                .method(spec.method(), spec.body() == null || spec.body().isEmpty()
                        ? BodyPublishers.noBody()
                        : BodyPublishers.ofString(spec.body()));
        spec.headers().forEach(builder::setHeader);
        return builder.build();
    }
}
