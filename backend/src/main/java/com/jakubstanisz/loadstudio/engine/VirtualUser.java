package com.jakubstanisz.loadstudio.engine;

import java.io.IOException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

class VirtualUser implements Runnable {

    private static final Duration TRANSPORT_ERROR_BACKOFF = Duration.ofMillis(100);

    private final HttpClient client;
    private final HttpRequest request;
    private final Duration requestTimeout;
    private final RunControl control;
    private final MetricsCollector metrics;

    VirtualUser(HttpClient client, HttpRequest request, Duration requestTimeout, RunControl control,
            MetricsCollector metrics) {
        this.client = client;
        this.request = request;
        this.requestTimeout = requestTimeout;
        this.control = control;
        this.metrics = metrics;
    }

    @Override
    public void run() {
        try {
            while (control.acquireRequest()) {
                sendRequest();
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
        }
    }

    private void sendRequest() throws InterruptedException {
        long startedAt = System.nanoTime();
        CompletableFuture<HttpResponse<Void>> exchange = null;
        try {
            exchange = client.sendAsync(request, BodyHandlers.discarding());
            HttpResponse<Void> response = exchange.get(requestTimeout.toNanos(), TimeUnit.NANOSECONDS);
            metrics.recordResponse(response.statusCode(), System.nanoTime() - startedAt);
        } catch (InterruptedException exception) {
            exchange.cancel(true);
            metrics.recordAborted();
            throw exception;
        } catch (TimeoutException exception) {
            exchange.cancel(true);
            handleTransportError(TransportError.TIMEOUT, startedAt);
        } catch (ExecutionException exception) {
            handleTransportError(classify(exception.getCause()), startedAt);
        } catch (RuntimeException exception) {
            handleTransportError(TransportError.OTHER, startedAt);
        }
    }

    private void handleTransportError(TransportError error, long startedAt) throws InterruptedException {
        if (control.isAborting()) {
            metrics.recordAborted();
            return;
        }
        metrics.recordError(error, System.nanoTime() - startedAt);
        Thread.sleep(TRANSPORT_ERROR_BACKOFF);
    }

    private static TransportError classify(Throwable cause) {
        return switch (cause) {
            case HttpTimeoutException ignored -> TransportError.TIMEOUT;
            case IOException ignored -> TransportError.CONNECTION;
            case null, default -> TransportError.OTHER;
        };
    }
}
