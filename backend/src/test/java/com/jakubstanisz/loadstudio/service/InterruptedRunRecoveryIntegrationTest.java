package com.jakubstanisz.loadstudio.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.jakubstanisz.loadstudio.IntegrationTest;
import com.jakubstanisz.loadstudio.domain.HttpMethod;
import com.jakubstanisz.loadstudio.domain.LoadProfile;
import com.jakubstanisz.loadstudio.domain.RunStatus;
import com.jakubstanisz.loadstudio.domain.TestRun;
import com.jakubstanisz.loadstudio.repository.TestRunRepository;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class InterruptedRunRecoveryIntegrationTest {

    @Autowired
    private InterruptedRunRecovery recovery;

    @Autowired
    private TestRunRepository testRunRepository;

    @Test
    void marksOrphanedRunsAsFailed() {
        LoadProfile profile =
                new LoadProfile("http://localhost/", HttpMethod.GET, Map.of(), null, 1, 1_000, 10, null);
        TestRun orphan = testRunRepository.save(new TestRun(null, "Orphan", profile, Instant.EPOCH));

        recovery.afterSingletonsInstantiated();

        TestRun recovered = testRunRepository.findById(orphan.getId()).orElseThrow();
        assertThat(recovered.getStatus()).isEqualTo(RunStatus.FAILED);
        assertThat(recovered.getFailureReason()).contains("stopped before the run finished");
        assertThat(recovered.getFinishedAt()).isNotNull();
    }
}
