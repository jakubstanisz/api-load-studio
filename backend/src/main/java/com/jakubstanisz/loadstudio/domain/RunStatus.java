package com.jakubstanisz.loadstudio.domain;

public enum RunStatus {
    RUNNING,
    COMPLETED,
    CANCELLED,
    FAILED;

    public boolean isFinished() {
        return this != RUNNING;
    }
}
