package com.jakubstanisz.loadstudio.config;

import com.jakubstanisz.loadstudio.service.HostResolver;
import java.net.InetAddress;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class NetworkConfig {

    @Bean
    HostResolver hostResolver() {
        return host -> List.of(InetAddress.getAllByName(host));
    }
}
