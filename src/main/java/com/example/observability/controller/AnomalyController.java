package com.example.observability.controller;

import com.example.observability.service.AnomalyService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/anomaly")
public class AnomalyController {
    private final AnomalyService anomalyService;

    public AnomalyController(AnomalyService anomalyService) {
        this.anomalyService = anomalyService;
    }

    @GetMapping
    public Map<String, String> inject(@RequestParam(defaultValue = "750") int delayMs,
                                      @RequestParam(defaultValue = "20") int errorPercent) {
        return Map.of("result", anomalyService.inject(delayMs, errorPercent));
    }

    @GetMapping("/slow-query")
    public Map<String, Object> slowQuery(@RequestParam(defaultValue = "50") int iterations) {
        return anomalyService.slowQuery(iterations);
    }
}
