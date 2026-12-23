package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.dto.RunDetailsResponse;
import com.jakubstanisz.loadstudio.dto.RunResponse;
import com.jakubstanisz.loadstudio.engine.MetricsSnapshot;

record RunEvent(String name, String id, Object data, boolean last) {

    static RunEvent snapshot(RunDetailsResponse details) {
        return new RunEvent("snapshot", String.valueOf(details.samples().size()), details, false);
    }

    static RunEvent metrics(MetricsSnapshot metrics) {
        return new RunEvent("metrics", String.valueOf(metrics.sample().sequence()), metrics, false);
    }

    static RunEvent completed(RunResponse run) {
        return new RunEvent("completed", "completed", run, true);
    }
}
