package com.jakubstanisz.loadstudio.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.jakubstanisz.loadstudio.IntegrationTest;
import com.jakubstanisz.loadstudio.domain.HttpMethod;
import com.jakubstanisz.loadstudio.domain.LoadProfile;
import com.jakubstanisz.loadstudio.domain.LoadTest;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;

@IntegrationTest
class LoadTestRepositoryIntegrationTest {

    private static final Instant CREATED_AT = Instant.parse("2026-01-01T10:00:00Z");

    @Autowired
    private LoadTestRepository repository;

    @Test
    void storesProfileWithHeadersAsJson() {
        LoadProfile profile = profile(30, null);

        LoadTest saved = repository.saveAndFlush(new LoadTest("Orders", profile, CREATED_AT));

        LoadTest found = repository.findById(saved.getId()).orElseThrow();
        assertThat(found.getProfile()).isEqualTo(profile);
        assertThat(found.getCreatedAt()).isEqualTo(CREATED_AT);
    }

    @Test
    void rejectsProfileWithBothLimits() {
        LoadTest loadTest = new LoadTest("Invalid", profile(30, 100L), CREATED_AT);

        assertThatThrownBy(() -> repository.saveAndFlush(loadTest))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    private static LoadProfile profile(Integer durationSeconds, Long totalRequests) {
        return new LoadProfile("http://localhost/orders", HttpMethod.POST, Map.of("X-Trace", "abc"), "{}", 10, 5_000,
                durationSeconds, totalRequests);
    }
}
