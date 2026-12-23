package com.jakubstanisz.loadstudio.service;

import lombok.RequiredArgsConstructor;
import org.springframework.context.SmartLifecycle;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class RunShutdownHandler implements SmartLifecycle {

    private final RunExecutionService runExecutionService;
    private volatile boolean running;

    @Override
    public void start() {
        runExecutionService.acceptRuns();
        running = true;
    }

    @Override
    public void stop() {
        runExecutionService.stopAllRuns();
        running = false;
    }

    @Override
    public boolean isRunning() {
        return running;
    }
}
