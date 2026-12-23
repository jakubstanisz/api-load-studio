package com.jakubstanisz.loadstudio.config;

import com.jakubstanisz.loadstudio.dto.ExportFormat;
import java.util.Locale;
import org.springframework.core.convert.converter.Converter;
import org.springframework.stereotype.Component;

@Component
public class ExportFormatConverter implements Converter<String, ExportFormat> {

    @Override
    public ExportFormat convert(String source) {
        return ExportFormat.valueOf(source.toUpperCase(Locale.ROOT));
    }
}
