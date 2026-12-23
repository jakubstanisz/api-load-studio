package com.jakubstanisz.loadstudio.controller;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jakubstanisz.loadstudio.IntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
class LoadTestApiIntegrationTest {

    private static final String PATH = "/api/load-tests";

    @Autowired
    private MockMvc mockMvc;

    @Test
    void managesLoadTestLifecycle() throws Exception {
        String location = mockMvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON)
                        .content(payload("Orders", "http://localhost:8080/orders", 10)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Orders"))
                .andExpect(jsonPath("$.headers.Accept").value("application/json"))
                .andReturn().getResponse().getHeader("Location");

        mockMvc.perform(put(location).contentType(MediaType.APPLICATION_JSON)
                        .content(payload("Orders v2", "http://localhost:8080/v2/orders", 25)))
                .andExpect(status().isOk());
        mockMvc.perform(get(location))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Orders v2"))
                .andExpect(jsonPath("$.concurrency").value(25));

        mockMvc.perform(delete(location)).andExpect(status().isNoContent());
        mockMvc.perform(get(location)).andExpect(status().isNotFound());
    }

    @Test
    void listsNewestLoadTestsFirst() throws Exception {
        for (String name : new String[] {"First", "Second"}) {
            mockMvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON)
                            .content(payload(name, "http://localhost/", 1)))
                    .andExpect(status().isCreated())
                    .andExpect(header().exists("Location"));
        }

        mockMvc.perform(get(PATH).param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].name").value("Second"))
                .andExpect(jsonPath("$.items[1].name").value("First"))
                .andExpect(jsonPath("$.size").value(2));
    }

    @Test
    void reportsEveryInvalidField() throws Exception {
        mockMvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content("{\"concurrency\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.errors[*].field", containsInAnyOrder(
                        "name", "targetUrl", "httpMethod", "concurrency", "requestTimeoutMs")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"file:///etc/passwd", "http://example.com/", "http://169.254.169.254/latest/meta-data"})
    void rejectsForbiddenTargets(String targetUrl) throws Exception {
        mockMvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content(payload("Unsafe", targetUrl, 1)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("targetUrl"));
    }

    @Test
    void rejectsMalformedRequests() throws Exception {
        mockMvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content("{\"httpMethod\":\"TRACE\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
        mockMvc.perform(get(PATH + "/not-a-uuid")).andExpect(status().isBadRequest());
        mockMvc.perform(get(PATH).param("size", "101"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("size"));
    }

    @Test
    void reportsUnknownLoadTest() throws Exception {
        UUID unknownId = UUID.randomUUID();

        mockMvc.perform(get(PATH + "/" + unknownId))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail", containsString(unknownId.toString())));
    }

    private static String payload(String name, String targetUrl, int concurrency) {
        return """
                {
                  "name": "%s",
                  "targetUrl": "%s",
                  "httpMethod": "GET",
                  "headers": {"Accept": "application/json"},
                  "concurrency": %d,
                  "requestTimeoutMs": 5000,
                  "durationSeconds": 10
                }
                """.formatted(name, targetUrl, concurrency);
    }
}
