package com.jakubstanisz.loadstudio.engine;

import java.time.Duration;

public interface RunHandle {

    void cancel();

    boolean awaitTermination(Duration timeout) throws InterruptedException;
}
