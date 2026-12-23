package com.jakubstanisz.loadstudio.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    OpenAPI loadStudioOpenApi() {
        return new OpenAPI().info(new Info()
                .title("API Load & Latency Studio")
                .description("Configure, run and monitor HTTP load tests")
                .version("1.0"));
    }
}
