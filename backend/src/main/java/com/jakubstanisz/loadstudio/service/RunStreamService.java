package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.dto.RunDetailsResponse;
import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Service
@RequiredArgsConstructor
public class RunStreamService {

    private static final long NO_TIMEOUT = 0L;
    private static final int QUEUE_CAPACITY = 64;
    private static final Duration HEARTBEAT_INTERVAL = Duration.ofSeconds(15);

    private final RunExecutionService runExecutionService;
    private final RunService runService;

    public SseEmitter open(UUID runId) {
        SseEmitter emitter = new SseEmitter(NO_TIMEOUT);
        RunSubscription subscription = new RunSubscription(emitter, QUEUE_CAPACITY, HEARTBEAT_INTERVAL);
        Optional<LiveRun> liveRun = runExecutionService.findLiveRun(runId)
                .filter(run -> run.subscribe(subscription));
        if (liveRun.isPresent()) {
            subscription.start(() -> liveRun.get().unsubscribe(subscription));
        } else {
            replayStoredRun(runId, subscription);
        }
        return emitter;
    }

    private void replayStoredRun(UUID runId, RunSubscription subscription) {
        RunDetailsResponse details = runService.getDetails(runId);
        if (details.run().status().isFinished()) {
            subscription.publish(RunEvent.snapshot(details));
            subscription.publish(RunEvent.completed(details.run()));
        } else {
            subscription.publish(RunEvent.finalSnapshot(details));
        }
        subscription.start(() -> { });
    }
}
