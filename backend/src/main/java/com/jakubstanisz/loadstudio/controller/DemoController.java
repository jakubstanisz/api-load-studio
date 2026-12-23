package com.jakubstanisz.loadstudio.controller;

import com.jakubstanisz.loadstudio.dto.DemoResponse;
import com.jakubstanisz.loadstudio.service.DemoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Demo")
@RestController
@RequiredArgsConstructor
public class DemoController {

    private static final int MAX_DELAY_MS = 10_000;

    private final DemoService demoService;

    @Operation(summary = "Respond with a configurable delay and error rate")
    @RequestMapping("/api/demo/simulate")
    public DemoResponse simulate(
            @RequestParam(defaultValue = "50") @Min(0) @Max(MAX_DELAY_MS) int delayMs,
            @RequestParam(defaultValue = "0") @Min(0) @Max(MAX_DELAY_MS) int jitterMs,
            @RequestParam(defaultValue = "0") @DecimalMin("0") @DecimalMax("1") double errorRate)
            throws InterruptedException {
        return demoService.simulate(delayMs, jitterMs, errorRate);
    }
}
