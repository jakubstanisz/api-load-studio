package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.dto.ExportFormat;
import com.jakubstanisz.loadstudio.dto.ExportedFile;
import com.jakubstanisz.loadstudio.dto.RunDetailsResponse;
import com.jakubstanisz.loadstudio.engine.MetricsSample;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

@Service
@RequiredArgsConstructor
public class RunExportService {

    private static final MediaType CSV = new MediaType("text", "csv", StandardCharsets.UTF_8);
    private static final String CSV_HEADER =
            "sequence,elapsed_ms,request_count,success_count,error_count,rps,p50_us,p95_us,p99_us,max_us";

    private final RunService runService;
    private final JsonMapper jsonMapper;

    public ExportedFile export(UUID runId, ExportFormat format) {
        RunDetailsResponse details = runService.getFinishedDetails(runId);
        return switch (format) {
            case JSON -> new ExportedFile("run-%s.json".formatted(runId), MediaType.APPLICATION_JSON,
                    jsonMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(details));
            case CSV -> new ExportedFile("run-%s.csv".formatted(runId), CSV,
                    toCsv(details.samples()).getBytes(StandardCharsets.UTF_8));
        };
    }

    private static String toCsv(List<MetricsSample> samples) {
        return Stream.concat(Stream.of(CSV_HEADER), samples.stream().map(RunExportService::toCsvRow))
                .collect(Collectors.joining("\r\n", "", "\r\n"));
    }

    private static String toCsvRow(MetricsSample sample) {
        return Stream.of(sample.sequence(), sample.elapsedMs(), sample.requestCount(), sample.successCount(),
                        sample.errorCount(), sample.rps(), sample.p50Us(), sample.p95Us(), sample.p99Us(),
                        sample.maxUs())
                .map(value -> Objects.toString(value, ""))
                .collect(Collectors.joining(","));
    }
}
