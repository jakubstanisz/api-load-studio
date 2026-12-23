package com.jakubstanisz.loadstudio.controller;

import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.lessThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jakubstanisz.loadstudio.service.DemoService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(DemoController.class)
@Import(DemoService.class)
class DemoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @ParameterizedTest
    @ValueSource(strings = {"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"})
    void acceptsEveryMethod(String method) throws Exception {
        mockMvc.perform(request(HttpMethod.valueOf(method), "/api/demo/simulate").param("delayMs", "0"))
                .andExpect(status().isOk());
    }

    @Test
    void addsJitterToDelay() throws Exception {
        mockMvc.perform(get("/api/demo/simulate").param("delayMs", "5").param("jitterMs", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.delayMs", allOf(greaterThanOrEqualTo(5), lessThanOrEqualTo(15))));
    }

    @Test
    void failsWhenErrorRateIsOne() throws Exception {
        mockMvc.perform(get("/api/demo/simulate").param("delayMs", "0").param("errorRate", "1"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail").value("Simulated failure"));
    }

    @ParameterizedTest
    @CsvSource({"delayMs, -1", "delayMs, 10001", "jitterMs, -1", "errorRate, 1.1", "errorRate, -0.1"})
    void rejectsParametersOutOfRange(String parameter, String value) throws Exception {
        mockMvc.perform(get("/api/demo/simulate").param(parameter, value))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value(parameter));
    }
}
