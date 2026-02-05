package com.gmail.merikbest2015.exception;

import com.gmail.merikbest2015.dto.ApiErrorResponse;
import com.gmail.merikbest2015.security.JwtAuthenticationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;

@ControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(JwtAuthenticationException.class)
    public ResponseEntity<ApiErrorResponse> handleJwtException(JwtAuthenticationException ex) {
        ApiErrorResponse error = ApiErrorResponse.builder()
                .status(ex.getHttpStatus())
                .message(ex.getMessage())
                .code(ex.getHttpStatus().value())
                .build();
        return new ResponseEntity<>(error, ex.getHttpStatus());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleGeneralException(Exception ex) {
        ApiErrorResponse error = ApiErrorResponse.builder()
                .status(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR)
                .message("An unexpected error occurred: " + ex.getMessage())
                .code(500)
                .build();
        return ResponseEntity.status(500).body(error);
    }
}