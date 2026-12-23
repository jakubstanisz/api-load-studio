package com.jakubstanisz.loadstudio.controller;

import com.jakubstanisz.loadstudio.config.LoadStudioProperties;
import com.jakubstanisz.loadstudio.dto.SettingsResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Settings")
@RestController
@RequiredArgsConstructor
public class SettingsController {

    private final LoadStudioProperties properties;

    @GetMapping("/api/settings")
    public SettingsResponse get() {
        return new SettingsResponse(properties.allowedTargetHosts(), properties.limits());
    }
}
