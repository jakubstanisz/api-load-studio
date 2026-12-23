package com.jakubstanisz.loadstudio.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.ResponseBodyEmitter.DataWithMediaType;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

class RunSubscriptionTest {

    private static final Duration LONG_HEARTBEAT = Duration.ofMinutes(1);

    private final RecordingEmitter emitter = new RecordingEmitter();
    private final CountDownLatch closed = new CountDownLatch(1);

    @Test
    void sendsEventsInOrderAndCompletesAfterTheLastOne() throws InterruptedException {
        RunSubscription subscription = new RunSubscription(emitter, 10, LONG_HEARTBEAT);
        subscription.publish(new RunEvent("snapshot", "0", "a", false));
        subscription.start(closed::countDown);
        subscription.publish(new RunEvent("completed", "completed", "b", true));

        assertThat(closed.await(2, TimeUnit.SECONDS)).isTrue();
        assertThat(emitter.completed.await(2, TimeUnit.SECONDS)).isTrue();
        assertThat(emitter.sent).hasSize(2);
        assertThat(emitter.sent.get(0)).contains("event:snapshot", "id:0");
        assertThat(emitter.sent.get(1)).contains("event:completed");
    }

    @Test
    void sendsHeartbeatWhenIdle() throws InterruptedException {
        RunSubscription subscription = new RunSubscription(emitter, 10, Duration.ofMillis(20));

        subscription.start(closed::countDown);

        assertThat(emitter.firstSend.await(2, TimeUnit.SECONDS)).isTrue();
        assertThat(emitter.sent.getFirst()).contains(":heartbeat");
        subscription.close();
        assertThat(closed.await(2, TimeUnit.SECONDS)).isTrue();
    }

    @Test
    void closesSlowClientWhenQueueOverflows() throws InterruptedException {
        emitter.blocked = true;
        RunSubscription subscription = new RunSubscription(emitter, 2, LONG_HEARTBEAT);
        subscription.start(closed::countDown);

        for (int index = 0; index < 4; index++) {
            subscription.publish(new RunEvent("metrics", "" + index, "data", false));
        }

        assertThat(closed.await(2, TimeUnit.SECONDS)).isTrue();
        assertThat(emitter.completed.await(2, TimeUnit.SECONDS)).isTrue();
    }

    @Test
    void notifiesListenerWhenClientDisconnects() throws InterruptedException {
        emitter.broken = true;
        RunSubscription subscription = new RunSubscription(emitter, 2, LONG_HEARTBEAT);
        subscription.start(closed::countDown);

        subscription.publish(new RunEvent("metrics", "1", "data", false));

        assertThat(closed.await(2, TimeUnit.SECONDS)).isTrue();
    }

    private static class RecordingEmitter extends SseEmitter {

        private final List<String> sent = new CopyOnWriteArrayList<>();
        private final CountDownLatch firstSend = new CountDownLatch(1);
        private final CountDownLatch completed = new CountDownLatch(1);
        private volatile boolean blocked;
        private volatile boolean broken;

        @Override
        public void send(SseEventBuilder builder) throws IOException {
            if (broken) {
                throw new IOException("Broken pipe");
            }
            if (blocked) {
                waitUntilInterrupted();
            }
            sent.add(builder.build().stream()
                    .map(DataWithMediaType::getData)
                    .map(Object::toString)
                    .collect(Collectors.joining()));
            firstSend.countDown();
        }

        @Override
        public void complete() {
            completed.countDown();
        }

        private static void waitUntilInterrupted() throws IOException {
            try {
                Thread.sleep(Duration.ofMinutes(1));
            } catch (InterruptedException exception) {
                throw new IOException(exception);
            }
        }
    }
}
