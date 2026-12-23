package com.jakubstanisz.loadstudio.controller;

import com.jakubstanisz.loadstudio.dto.RunDetailsResponse;
import com.jakubstanisz.loadstudio.dto.RunResponse;
import com.jakubstanisz.loadstudio.service.RunService;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.net.URI;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Runs")
@RestController
@RequiredArgsConstructor
public class RunController {

    private final RunService runService;

    @PostMapping("/api/load-tests/{loadTestId}/runs")
    public ResponseEntity<RunResponse> start(@PathVariable UUID loadTestId) {
        RunResponse run = runService.start(loadTestId);
        return ResponseEntity.created(URI.create("/api/runs/" + run.id())).body(run);
    }

    @PostMapping("/api/runs/{id}/cancel")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void cancel(@PathVariable UUID id) {
        runService.cancel(id);
    }

    @GetMapping("/api/runs/{id}")
    public RunDetailsResponse get(@PathVariable UUID id) {
        return runService.getDetails(id);
    }
}
