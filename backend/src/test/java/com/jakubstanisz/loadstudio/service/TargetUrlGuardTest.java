package com.jakubstanisz.loadstudio.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.jakubstanisz.loadstudio.config.LoadStudioProperties;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class TargetUrlGuardTest {

    private static final Map<String, String> DNS = Map.of(
            "localhost", "127.0.0.1",
            "127.0.0.1", "127.0.0.1",
            "api.example.com", "93.184.215.14",
            "metadata.example.com", "169.254.169.254",
            "169.254.169.254", "169.254.169.254",
            "multicast.example.com", "224.0.0.1",
            "0.0.0.0", "0.0.0.0",
            "[::1]", "::1",
            "[::]", "::");

    private final TargetUrlGuard guard = guardAllowing(
            "localhost", "127.0.0.1", "api.example.com:8443", "metadata.example.com", "169.254.169.254",
            "multicast.example.com", "0.0.0.0", "[::1]", "[::]", "unknown.example.com");

    @ParameterizedTest
    @ValueSource(strings = {
        "http://localhost",
        "http://LOCALHOST:8080/api?delay=10",
        "http://localhost.:8080/",
        "https://127.0.0.1:9000/path",
        "https://api.example.com:8443/users",
        "http://[::1]:8080/"
    })
    void acceptsAllowedTargets(String url) {
        assertThat(guard.requireAllowed(url)).hasToString(url);
    }

    @ParameterizedTest
    @CsvSource({
        "file:///etc/passwd, http or https",
        "ftp://localhost/file, http or https",
        "gopher://localhost, http or https",
        "/relative/path, http or https",
        "http://user:secret@localhost/, credentials",
        "http://localhost@evil.example.com/, credentials",
        "http:///missing-host, valid host",
        "http://local host/, valid URL",
        "http://localhost:99999/, valid port",
        "http://evil.example.com/, allowed targets",
        "http://localhost.evil.example.com/, allowed targets",
        "http://2130706433/, allowed targets",
        "https://api.example.com/, allowed targets",
        "https://api.example.com:9443/, allowed targets",
        "http://unknown.example.com/, cannot be resolved"
    })
    void rejectsUnsafeTargets(String url, String expectedMessage) {
        assertThatThrownBy(() -> guard.requireAllowed(url))
                .isInstanceOf(InvalidFieldException.class)
                .hasMessageContaining(expectedMessage)
                .extracting("field").isEqualTo("targetUrl");
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "http://169.254.169.254/latest/meta-data",
        "http://metadata.example.com/",
        "http://multicast.example.com/",
        "http://0.0.0.0:8080/",
        "http://[::]:8080/"
    })
    void rejectsForbiddenAddressesEvenWhenListed(String url) {
        assertThatThrownBy(() -> guard.requireAllowed(url)).hasMessageContaining("forbidden address");
    }

    @Test
    void failsFastOnInvalidConfiguration() {
        assertThatThrownBy(() -> guardAllowing("not a host")).isInstanceOf(IllegalArgumentException.class);
    }

    private static TargetUrlGuard guardAllowing(String... hosts) {
        return new TargetUrlGuard(new LoadStudioProperties(List.of(hosts), 1, null), TargetUrlGuardTest::resolve);
    }

    private static List<InetAddress> resolve(String host) throws UnknownHostException {
        String address = DNS.get(host.toLowerCase().replaceAll("\\.$", ""));
        if (address == null) {
            throw new UnknownHostException(host);
        }
        return List.of(InetAddress.getByName(address));
    }
}
