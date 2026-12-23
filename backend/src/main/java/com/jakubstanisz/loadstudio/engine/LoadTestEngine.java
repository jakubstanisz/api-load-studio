package com.jakubstanisz.loadstudio.engine;

import org.springframework.stereotype.Component;

@Component
public class LoadTestEngine {

    public RunHandle start(RunSpec spec, RunListener listener) {
        LoadTestRun run = new LoadTestRun(spec, listener);
        Thread.ofVirtual().name("load-test-run").start(run);
        return run;
    }
}
