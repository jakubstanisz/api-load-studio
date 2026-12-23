package com.jakubstanisz.loadstudio.controller;

import com.jakubstanisz.loadstudio.domain.RunStatus;
import com.jakubstanisz.loadstudio.dto.ExportFormat;
import com.jakubstanisz.loadstudio.dto.ExportedFile;
import com.jakubstanisz.loadstudio.dto.PageResponse;
import com.jakubstanisz.loadstudio.dto.RunComparisonResponse;
import com.jakubstanisz.loadstudio.dto.RunDetailsResponse;
import com.jakubstanisz.loadstudio.dto.RunFilter;
import com.jakubstanisz.loadstudio.dto.RunResponse;
import com.jakubstanisz.loadstudio.dto.RunSortField;
import com.jakubstanisz.loadstudio.service.RunComparisonService;
import com.jakubstanisz.loadstudio.service.RunExportService;
import com.jakubstanisz.loadstudio.service.RunService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.time.Instant;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Runs")
@RestController
@RequiredArgsConstructor
public class RunController {

    private final RunService runService;
    private final RunComparisonService runComparisonService;
    private final RunExportService runExportService;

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

    @GetMapping("/api/runs")
    public PageResponse<RunResponse> list(
            @RequestParam(required = false) RunStatus status,
            @RequestParam(required = false) UUID loadTestId,
            @RequestParam(required = false) @Size(max = 200) String search,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(defaultValue = "STARTED_AT") RunSortField sort,
            @RequestParam(defaultValue = "DESC") Sort.Direction direction,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return runService.list(new RunFilter(status, loadTestId, search, from, to), sort, direction, page, size);
    }

    @GetMapping("/api/runs/compare")
    public RunComparisonResponse compare(@RequestParam UUID baseline, @RequestParam UUID candidate) {
        return runComparisonService.compare(baseline, candidate);
    }

    @GetMapping("/api/runs/{id}/export")
    public ResponseEntity<byte[]> export(
            @PathVariable UUID id, @RequestParam(defaultValue = "JSON") ExportFormat format) {
        ExportedFile file = runExportService.export(id, format);
        ContentDisposition disposition = ContentDisposition.attachment().filename(file.fileName()).build();
        return ResponseEntity.ok()
                .contentType(file.mediaType())
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(file.content());
    }

    @DeleteMapping("/api/runs/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        runService.delete(id);
    }

    @GetMapping("/api/runs/{id}")
    public RunDetailsResponse get(@PathVariable UUID id) {
        return runService.getDetails(id);
    }
}
