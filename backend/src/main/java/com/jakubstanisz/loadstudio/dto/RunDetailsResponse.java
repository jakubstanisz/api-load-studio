package com.jakubstanisz.loadstudio.dto;

import com.jakubstanisz.loadstudio.engine.MetricsSample;
import java.util.List;

public record RunDetailsResponse(RunResponse run, List<MetricsSample> samples) {
}
