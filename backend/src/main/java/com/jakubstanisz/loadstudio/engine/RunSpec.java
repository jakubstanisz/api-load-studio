package com.jakubstanisz.loadstudio.engine;

import java.net.URI;
import java.time.Duration;
import java.util.Map;

public record RunSpec(
        URI targetUrl,
        String method,
        Map<String, String> headers,
        String body,
        int concurrency,
        Duration timeLimit,
        Long requestLimit,
        Duration requestTimeout) {
}
