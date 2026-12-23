package com.jakubstanisz.loadstudio.dto;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum RunSortField {
    STARTED_AT("startedAt"),
    AVERAGE_RPS("summary.averageRps"),
    LATENCY_P95("summary.latencyP95Us");

    private final String property;
}
