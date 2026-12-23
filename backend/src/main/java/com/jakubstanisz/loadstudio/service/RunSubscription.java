package com.jakubstanisz.loadstudio.service;

import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.TimeUnit;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter.SseEventBuilder;

@Slf4j
class RunSubscription {

    private final SseEmitter emitter;
    private final Duration heartbeatInterval;
    private final BlockingQueue<RunEvent> events;
    private final Thread sender;
    private Runnable closeListener = () -> { };

    RunSubscription(SseEmitter emitter, int queueCapacity, Duration heartbeatInterval) {
        this.emitter = emitter;
        this.heartbeatInterval = heartbeatInterval;
        this.events = new ArrayBlockingQueue<>(queueCapacity);
        this.sender = Thread.ofVirtual().name("run-stream").unstarted(this::sendEvents);
    }

    void start(Runnable closeListener) {
        this.closeListener = closeListener;
        emitter.onCompletion(this::close);
        emitter.onTimeout(this::close);
        emitter.onError(ignored -> close());
        sender.start();
    }

    void publish(RunEvent event) {
        if (!events.offer(event)) {
            log.warn("Closing a run stream because the client reads too slowly");
            close();
        }
    }

    void close() {
        sender.interrupt();
    }

    private void sendEvents() {
        try {
            boolean open = true;
            while (open) {
                RunEvent event = events.poll(heartbeatInterval.toMillis(), TimeUnit.MILLISECONDS);
                emitter.send(event == null ? SseEmitter.event().comment("heartbeat") : toSseEvent(event));
                open = event == null || !event.last();
            }
        } catch (IOException | IllegalStateException exception) {
            log.debug("Run stream was closed by the client", exception);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
        } finally {
            closeListener.run();
            emitter.complete();
        }
    }

    private static SseEventBuilder toSseEvent(RunEvent event) {
        return SseEmitter.event().name(event.name()).id(event.id()).data(event.data());
    }
}
