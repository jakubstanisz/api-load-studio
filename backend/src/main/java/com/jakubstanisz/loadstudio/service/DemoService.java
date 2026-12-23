package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.dto.DemoResponse;
import java.time.Duration;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.stereotype.Service;

@Service
public class DemoService {

    public DemoResponse simulate(int delayMs, int jitterMs, double errorRate) throws InterruptedException {
        ThreadLocalRandom random = ThreadLocalRandom.current();
        long actualDelayMs = delayMs + random.nextLong(jitterMs + 1L);
        Thread.sleep(Duration.ofMillis(actualDelayMs));
        if (random.nextDouble() < errorRate) {
            throw new SimulatedFailureException();
        }
        return new DemoResponse("ok", actualDelayMs);
    }
}
