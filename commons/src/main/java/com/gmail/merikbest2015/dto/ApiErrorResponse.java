package com.gmail.merikbest2015.dto;

import lombok.Builder;
import lombok.Data;
import org.springframework.http.HttpStatus;

@Data
@Builder
public class ApiErrorResponse {
    private HttpStatus status;
    private String message;
    private int code; // e.g., 401, 403, 404
}