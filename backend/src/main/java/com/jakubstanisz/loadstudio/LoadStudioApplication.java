package com.jakubstanisz.loadstudio;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class LoadStudioApplication {

    public static void main(String[] args) {
        SpringApplication.run(LoadStudioApplication.class, args);
    }

}
