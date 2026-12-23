package com.jakubstanisz.loadstudio.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class InterruptedRunRecovery implements SmartInitializingSingleton {

    private final RunResultService runResultService;

    @Override
    public void afterSingletonsInstantiated() {
        int recoveredRuns = runResultService.failInterruptedRuns();
        if (recoveredRuns > 0) {
            log.warn("Marked {} interrupted run(s) as failed", recoveredRuns);
        }
    }
}
