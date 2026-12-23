package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.config.LoadStudioProperties;
import java.net.InetAddress;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.UnknownHostException;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class TargetUrlGuard {

    private static final String FIELD = "targetUrl";
    private static final Set<String> ALLOWED_SCHEMES = Set.of("http", "https");
    private static final int ANY_PORT = -1;
    private static final int MAX_PORT = 65535;

    private final Set<AllowedHost> allowedHosts;
    private final HostResolver hostResolver;

    public TargetUrlGuard(LoadStudioProperties properties, HostResolver hostResolver) {
        this.allowedHosts = properties.allowedTargetHosts().stream()
                .map(AllowedHost::parse)
                .collect(Collectors.toUnmodifiableSet());
        this.hostResolver = hostResolver;
    }

    public URI requireAllowed(String targetUrl) {
        URI uri = parse(targetUrl);
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if (!ALLOWED_SCHEMES.contains(scheme)) {
            throw violation("must use the http or https scheme");
        }
        if (uri.getRawUserInfo() != null) {
            throw violation("must not contain credentials");
        }
        if (uri.getHost() == null) {
            throw violation("must contain a valid host");
        }
        if (uri.getPort() == 0 || uri.getPort() > MAX_PORT) {
            throw violation("must contain a valid port");
        }
        requireAllowedHost(uri, scheme);
        requireSafeAddresses(uri.getHost());
        return uri;
    }

    private void requireAllowedHost(URI uri, String scheme) {
        String host = normalize(uri.getHost());
        int port = uri.getPort() == ANY_PORT ? defaultPort(scheme) : uri.getPort();
        boolean allowed = allowedHosts.contains(new AllowedHost(host, ANY_PORT))
                || allowedHosts.contains(new AllowedHost(host, port));
        if (!allowed) {
            throw violation("host %s:%d is not on the list of allowed targets".formatted(host, port));
        }
    }

    private void requireSafeAddresses(String host) {
        List<InetAddress> addresses;
        try {
            addresses = hostResolver.resolve(host);
        } catch (UnknownHostException exception) {
            throw violation("host %s cannot be resolved".formatted(host));
        }
        if (addresses.stream().anyMatch(TargetUrlGuard::isForbidden)) {
            throw violation("host %s resolves to a forbidden address".formatted(host));
        }
    }

    private static boolean isForbidden(InetAddress address) {
        return address.isLinkLocalAddress() || address.isMulticastAddress() || address.isAnyLocalAddress();
    }

    private static URI parse(String targetUrl) {
        try {
            return new URI(targetUrl);
        } catch (URISyntaxException exception) {
            throw violation("must be a valid URL");
        }
    }

    private static int defaultPort(String scheme) {
        return "https".equals(scheme) ? 443 : 80;
    }

    private static String normalize(String host) {
        String lowerCaseHost = host.toLowerCase(Locale.ROOT);
        return lowerCaseHost.endsWith(".")
                ? lowerCaseHost.substring(0, lowerCaseHost.length() - 1)
                : lowerCaseHost;
    }

    private static InvalidFieldException violation(String message) {
        return new InvalidFieldException(FIELD, message);
    }

    private record AllowedHost(String host, int port) {

        static AllowedHost parse(String entry) {
            URI uri = URI.create("http://" + entry.strip());
            if (uri.getHost() == null) {
                throw new IllegalArgumentException("Invalid allowed target host: " + entry);
            }
            return new AllowedHost(normalize(uri.getHost()), uri.getPort());
        }
    }
}
