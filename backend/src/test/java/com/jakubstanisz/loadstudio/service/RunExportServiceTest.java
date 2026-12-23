package com.jakubstanisz.loadstudio.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.jakubstanisz.loadstudio.dto.ExportFormat;
import com.jakubstanisz.loadstudio.dto.ExportedFile;
import com.jakubstanisz.loadstudio.dto.RunDetailsResponse;
import com.jakubstanisz.loadstudio.engine.MetricsSample;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class RunExportServiceTest {

    private static final UUID RUN_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    private final RunService runService = mock(RunService.class);
    private final RunExportService exportService = new RunExportService(runService, JsonMapper.shared());

    @Test
    void writesSamplesAsCsvWithEmptyCellsForMissingLatency() {
        when(runService.getFinishedDetails(RUN_ID)).thenReturn(new RunDetailsResponse(null, List.of(
                new MetricsSample(1, 1_000, 10, 9, 1, 10.5, 1L, 2L, 3L, 4L),
                new MetricsSample(2, 2_000, 0, 0, 0, 0, null, null, null, null))));

        ExportedFile file = exportService.export(RUN_ID, ExportFormat.CSV);

        assertThat(file.fileName()).isEqualTo("run-00000000-0000-0000-0000-000000000001.csv");
        assertThat(new String(file.content(), StandardCharsets.UTF_8)).isEqualTo(String.join("\r\n",
                "sequence,elapsed_ms,request_count,success_count,error_count,rps,p50_us,p95_us,p99_us,max_us",
                "1,1000,10,9,1,10.5,1,2,3,4",
                "2,2000,0,0,0,0.0,,,,",
                ""));
    }
}
