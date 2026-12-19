package com.example.eventmgmt;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler({BusinessRuleException.class, ResourceNotFoundException.class,
        DataIntegrityViolationException.class, MethodArgumentNotValidException.class,
        HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    ResponseEntity<?> handle(Exception exception, HttpServletRequest request) {
        HttpStatus status = HttpStatus.BAD_REQUEST;
        String message = "Malformed JSON or invalid field type";
        Map<String,Object> body = new LinkedHashMap<>();
        if(exception instanceof MethodArgumentNotValidException invalid){
            Map<String,String> fields = new TreeMap<>();
            invalid.getBindingResult().getFieldErrors().forEach(error ->
                fields.putIfAbsent(error.getField(),error.getDefaultMessage()));
            body.put("fieldErrors",fields);
            message="Validation failed";
        } else if(exception instanceof MethodArgumentTypeMismatchException bad){
            message="Invalid value for "+bad.getName();
        } else if(exception instanceof ResourceNotFoundException){
            status=HttpStatus.NOT_FOUND;
            message=exception.getMessage();
        } else if(exception instanceof BusinessRuleException || exception instanceof DataIntegrityViolationException){
            status=HttpStatus.CONFLICT;
            message=exception instanceof BusinessRuleException ? exception.getMessage() :
              "Duplicate code, speaker email or conflicting database reference";
        }
        body.put("timestamp", Instant.now());
        body.put("status",status.value());
        body.put("error",status.getReasonPhrase());
        body.put("message",message);
        body.put("path",request.getRequestURI());
        return ResponseEntity.status(status).body(body);
    }
}
