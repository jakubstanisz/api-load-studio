package com.jakubstanisz.loadstudio.dto;

import com.jakubstanisz.loadstudio.config.LoadStudioProperties.Limits;
import java.util.List;

public record SettingsResponse(List<String> allowedTargetHosts, Limits limits) {
}
