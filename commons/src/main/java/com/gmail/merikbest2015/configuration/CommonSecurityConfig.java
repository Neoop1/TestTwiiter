package com.gmail.merikbest2015.configuration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configuration.WebSecurityCustomizer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.util.matcher.AntPathRequestMatcher;

import javax.crypto.spec.SecretKeySpec;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@ConditionalOnProperty(name = "twitter.security.enabled", havingValue = "true", matchIfMissing = true)
public class CommonSecurityConfig {

    @Value("${AMAZON_TOKEN_SECRET:dejavu_secret_key_for_twitter_clone_2026_long_enough_for_256_bits}")
    private String secretKey;

    /**
     * WebSecurityCustomizer ignores these paths entirely. 
     * Use this ONLY for static assets or infra endpoints that never need a User context.
     */
    @Bean
    public WebSecurityCustomizer webSecurityCustomizer() {
        return (web) -> web.ignoring()
                .requestMatchers(new AntPathRequestMatcher("/actuator/**"))
                .requestMatchers(new AntPathRequestMatcher("/websocket/**"));
    }

    /**
     * Decode JWT using the shared secret from Config Server.
     * Removed the "fallback" to ensure we don't accidentally validate 
     * against the wrong key if the config fails to load.
     */
    @Bean
    @ConditionalOnMissingBean
    public JwtDecoder jwtDecoder() {
        if (secretKey == null || secretKey.isEmpty()) {
            throw new IllegalArgumentException("JWT Secret key must not be null or empty. Check Config Server.");
        }
        byte[] bytes = secretKey.getBytes();
        SecretKeySpec originalKey = new SecretKeySpec(bytes, 0, bytes.length, "HmacSHA256");
        return NimbusJwtDecoder.withSecretKey(originalKey).build();
    }

    @Bean
    @ConditionalOnMissingBean(SecurityFilterChain.class)
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                // Maintain statelessness for Microservices
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // Public: Login and Registration
                        .requestMatchers(
                                new AntPathRequestMatcher("/api/v1/auth/**"),
                                new AntPathRequestMatcher("/ui/v1/auth/**")
                        ).permitAll()
                        
                        // SECURE: /ui/v1/user/token MUST be authenticated.
                        // If it's permitAll(), the SecurityContext won't populate, 
                        // causing a 500 NullPointerException in your Controller.
                        .requestMatchers(
                                new AntPathRequestMatcher("/ui/v1/user/token")
                        ).authenticated()
                        
                        // All other endpoints require a valid JWT
                        .anyRequest().authenticated()
                )
                // Inside filterChain(HttpSecurity http) in Check 3
                .oauth2ResourceServer(oauth2 -> oauth2
                    .jwt(Customizer.withDefaults())
                    .authenticationEntryPoint((request, response, authException) -> {
                        response.setStatus(401);
                        response.setCharacterEncoding("UTF-8");
                        response.setContentType("application/json");
                        response.getWriter().write("{ \"message\": \"Unauthorized: Token invalid or expired\", \"code\": 401 }");
                    })
                );
               
        return http.build();
    }
}