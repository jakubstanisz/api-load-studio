package com.jakubstanisz.loadstudio.service;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.jakubstanisz.loadstudio.config.LoadStudioProperties;
import com.jakubstanisz.loadstudio.config.LoadStudioProperties.Limits;
import com.jakubstanisz.loadstudio.domain.HttpMethod;
import com.jakubstanisz.loadstudio.domain.LoadProfile;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class LoadProfileValidatorTest {

    private static final String URL = "http://localhost/";

    private final TargetUrlGuard targetUrlGuard = mock(TargetUrlGuard.class);
    private final LoadProfileValidator validator = new LoadProfileValidator(
            new LoadStudioProperties(List.of("localhost"), 1, new Limits(100, 60, 1_000, 100, 5_000, 10)),
            targetUrlGuard);

    @Test
    void acceptsProfileAtTheLimits() {
        assertThatCode(() -> validator.validate(profile(Map.of("X-Api-Key", "k"), "1234567890", 100, 5_000, 60, null)))
                .doesNotThrowAnyException();
        assertThatCode(() -> validator.validate(profile(Map.of(), null, 1, 100, null, 1_000L)))
                .doesNotThrowAnyException();
    }

    @ParameterizedTest
    @CsvSource(nullValues = "null", value = {
        "101, 1000, 10, null, concurrency",
        "1, 99, 10, null, requestTimeoutMs",
        "1, 5001, 10, null, requestTimeoutMs",
        "1, 1000, 61, null, durationSeconds",
        "1, 1000, null, 1001, totalRequests",
        "1, 1000, null, null, durationSeconds",
        "1, 1000, 10, 10, durationSeconds"
    })
    void rejectsValuesOutsideLimits(int concurrency, int timeout, Integer duration, Long requests, String field) {
        assertInvalid(profile(Map.of(), null, concurrency, timeout, duration, requests), field);
    }

    @Test
    void measuresBodyInBytes() {
        assertInvalid(profile(Map.of(), "żżżżżż", 1, 1_000, 10, null), "body");
    }

    @ParameterizedTest
    @ValueSource(strings = {"Host", "content-length", "Connection", "Expect", "Upgrade", "Transfer-Encoding", "Bad Name", ""})
    void rejectsUnsupportedHeaderNames(String name) {
        assertInvalid(profile(Map.of(name, "value"), null, 1, 1_000, 10, null), "headers");
    }

    @ParameterizedTest
    @ValueSource(strings = {"a\r\nX-Injected: b", "a\nb", "\u0000", "\u0142"})
    void rejectsUnsafeHeaderValues(String value) {
        assertInvalid(profile(Map.of("X-Test", value), null, 1, 1_000, 10, null), "headers");
    }

    @Test
    void propagatesTargetUrlViolation() {
        when(targetUrlGuard.requireAllowed(anyString()))
                .thenThrow(new InvalidFieldException("targetUrl", "not allowed"));

        assertInvalid(profile(Map.of(), null, 1, 1_000, 10, null), "targetUrl");
    }

    private void assertInvalid(LoadProfile profile, String field) {
        assertThatThrownBy(() -> validator.validate(profile))
                .isInstanceOf(InvalidFieldException.class)
                .extracting("field").isEqualTo(field);
    }

    private static LoadProfile profile(Map<String, String> headers, String body, int concurrency, int timeout,
            Integer duration, Long requests) {
        return new LoadProfile(URL, HttpMethod.GET, headers, body, concurrency, timeout, duration, requests);
    }
}
