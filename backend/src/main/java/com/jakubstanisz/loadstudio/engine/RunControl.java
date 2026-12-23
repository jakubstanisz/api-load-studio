package com.jakubstanisz.loadstudio.engine;

import java.util.concurrent.atomic.AtomicLong;

class RunControl {

    private final AtomicLong remainingRequests;
    private volatile boolean stopped;
    private volatile boolean aborting;

    RunControl(Long requestLimit) {
        remainingRequests = requestLimit == null ? null : new AtomicLong(requestLimit);
    }

    boolean acquireRequest() {
        return !stopped && (remainingRequests == null || remainingRequests.getAndDecrement() > 0);
    }

    void stopIssuingRequests() {
        stopped = true;
    }

    void abortInFlightRequests() {
        aborting = true;
        stopped = true;
    }

    boolean isAborting() {
        return aborting;
    }
}
