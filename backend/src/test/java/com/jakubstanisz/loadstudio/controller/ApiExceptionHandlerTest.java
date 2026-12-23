package com.jakubstanisz.loadstudio.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jakubstanisz.loadstudio.service.ConflictException;
import com.jakubstanisz.loadstudio.service.InvalidFieldException;
import com.jakubstanisz.loadstudio.service.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

class ApiExceptionHandlerTest {

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new FailingController())
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    @Test
    void mapsMissingResourceToNotFound() throws Exception {
        mockMvc.perform(get("/missing"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Load test 42 was not found"));
    }

    @Test
    void mapsConflict() throws Exception {
        mockMvc.perform(get("/conflict"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Another run is active"));
    }

    @Test
    void mapsInvalidFieldToViolation() throws Exception {
        mockMvc.perform(get("/invalid-field"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("targetUrl"))
                .andExpect(jsonPath("$.errors[0].message").value("host is not allowed"));
    }

    @Test
    void listsViolationsOfInvalidBody() throws Exception {
        mockMvc.perform(post("/body").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\" \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.errors[0].field").value("name"));
    }

    @Test
    void listsViolationsOfInvalidParameter() throws Exception {
        mockMvc.perform(get("/parameter").param("delay", "11"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("delay"));
    }

    @Test
    void hidesDetailsOfUnexpectedErrors() throws Exception {
        mockMvc.perform(get("/unexpected"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail").value("An unexpected error occurred"));
    }

    record Payload(@NotBlank String name) {
    }

    @RestController
    static class FailingController {

        @GetMapping("/missing")
        void missing() {
            throw new ResourceNotFoundException("Load test", 42);
        }

        @GetMapping("/conflict")
        void conflict() {
            throw new ConflictException("Another run is active");
        }

        @GetMapping("/invalid-field")
        void invalidField() {
            throw new InvalidFieldException("targetUrl", "host is not allowed");
        }

        @PostMapping("/body")
        void body(@Valid @RequestBody Payload payload) {
        }

        @GetMapping("/parameter")
        void parameter(@RequestParam("delay") @Max(10) int delay) {
        }

        @GetMapping("/unexpected")
        void unexpected() {
            throw new IllegalStateException("database password is wrong");
        }
    }
}
