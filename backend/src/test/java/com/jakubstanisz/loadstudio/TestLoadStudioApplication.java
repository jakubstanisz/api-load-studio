package com.jakubstanisz.loadstudio;

import org.springframework.boot.SpringApplication;

public class TestLoadStudioApplication {

    public static void main(String[] args) {
        SpringApplication.from(LoadStudioApplication::main)
                .with(TestcontainersConfiguration.class)
                .run(args);
    }
}
