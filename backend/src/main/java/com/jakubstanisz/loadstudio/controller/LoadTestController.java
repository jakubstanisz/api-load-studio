package com.jakubstanisz.loadstudio.controller;

import com.jakubstanisz.loadstudio.dto.LoadTestRequest;
import com.jakubstanisz.loadstudio.dto.LoadTestResponse;
import com.jakubstanisz.loadstudio.dto.PageResponse;
import com.jakubstanisz.loadstudio.service.LoadTestService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.net.URI;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Load tests")
@RestController
@RequestMapping("/api/load-tests")
@RequiredArgsConstructor
public class LoadTestController {

    private final LoadTestService loadTestService;

    @PostMapping
    public ResponseEntity<LoadTestResponse> create(@Valid @RequestBody LoadTestRequest request) {
        LoadTestResponse created = loadTestService.create(request);
        return ResponseEntity.created(URI.create("/api/load-tests/" + created.id())).body(created);
    }

    @GetMapping
    public PageResponse<LoadTestResponse> list(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return loadTestService.list(page, size);
    }

    @GetMapping("/{id}")
    public LoadTestResponse get(@PathVariable UUID id) {
        return loadTestService.get(id);
    }

    @PutMapping("/{id}")
    public LoadTestResponse update(@PathVariable UUID id, @Valid @RequestBody LoadTestRequest request) {
        return loadTestService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        loadTestService.delete(id);
    }
}
