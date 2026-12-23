package com.jakubstanisz.loadstudio.dto;

import org.springframework.http.MediaType;

public record ExportedFile(String fileName, MediaType mediaType, byte[] content) {
}
