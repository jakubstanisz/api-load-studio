package com.jakubstanisz.loadstudio.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jakubstanisz.loadstudio.config.LoadStudioProperties;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(SettingsController.class)
@EnableConfigurationProperties(LoadStudioProperties.class)
class SettingsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void exposesLimitsAndAllowedHosts() throws Exception {
        mockMvc.perform(get("/api/settings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.allowedTargetHosts[0]").value("localhost"))
                .andExpect(jsonPath("$.limits.maxConcurrency").value(1000))
                .andExpect(jsonPath("$.limits.maxDurationSeconds").value(600));
    }
}
