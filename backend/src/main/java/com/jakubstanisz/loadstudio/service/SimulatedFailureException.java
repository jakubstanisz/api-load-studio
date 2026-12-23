package com.jakubstanisz.loadstudio.service;

public class SimulatedFailureException extends RuntimeException {

    public SimulatedFailureException() {
        super("Simulated failure", null, false, false);
    }
}
