package com.jakubstanisz.loadstudio.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.jakubstanisz.loadstudio.domain.HttpMethod;
import com.jakubstanisz.loadstudio.domain.LoadProfile;
import java.util.Map;
import org.junit.jupiter.api.Test;

class SensitiveHeaderMaskerTest {

    private final SensitiveHeaderMasker masker = new SensitiveHeaderMasker();

    @Test
    void masksOnlySensitiveHeaders() {
        LoadProfile profile = new LoadProfile("http://localhost/", HttpMethod.GET,
                Map.of("Authorization", "Bearer abc", "X-API-Key", "key", "Cookie", "id=1", "Accept", "text/html"),
                null, 1, 1_000, 10, null);

        LoadProfile masked = masker.mask(profile);

        assertThat(masked.headers()).containsExactlyInAnyOrderEntriesOf(
                Map.of("Authorization", "***", "X-API-Key", "***", "Cookie", "***", "Accept", "text/html"));
        assertThat(masked.targetUrl()).isEqualTo(profile.targetUrl());
    }
}
