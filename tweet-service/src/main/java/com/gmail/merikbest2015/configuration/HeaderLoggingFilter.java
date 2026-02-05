package com.gmail.merikbest2015.configuration;

import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

@Component
public class HeaderLoggingFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, 
                                    HttpServletResponse response, 
                                    FilterChain filterChain) throws ServletException, IOException {
        
        String userId = request.getHeader("X-Auth-User-Id");
        String userEmail = request.getHeader("X-User-Email");

        if (userId != null || userEmail != null) {
            System.out.println("📥 TWEET-SERVICE incoming headers:");
            System.out.println("   -> X-Auth-User-Id: " + userId);
            System.out.println("   -> X-User-Email:   " + userEmail);
        } else {
            System.out.println("⚠️ TWEET-SERVICE: No Auth Headers found for path: " + request.getRequestURI());
        }

        filterChain.doFilter(request, response);
    }
}