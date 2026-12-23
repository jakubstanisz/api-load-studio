package com.jakubstanisz.loadstudio.dto;

import com.jakubstanisz.loadstudio.domain.RunStatus;
import java.time.Instant;
import java.util.UUID;

public record RunFilter(RunStatus status, UUID loadTestId, String search, Instant from, Instant to) {
}
