package com.gmail.merikbest2015.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Date;

@Component
@RequiredArgsConstructor
public class JwtProvider {

    @Value("${jwt.header:Authorization}")
    private String authorizationHeader;

    // This MUST match the secret in your Gateway SecurityConfig
    @Value("${AMAZON_TOKEN_SECRET:dejavu_secret_key_for_twitter_clone_2026_long_enough_for_256_bits}")
    private String secretKey;

    @Value("${jwt.expiration:6048000}")
    private long validityInMilliseconds;

    /**
     * Generates a JWT containing the User ID, Email, and Role.
     */
    public String createToken(Long userId, String email, String role) {
        Claims claims = Jwts.claims().setSubject(email);
        claims.put("id", userId);   // The numeric ID for downstream services
        claims.put("role", role);
        
        Date now = new Date();
        Date validity = new Date(now.getTime() + validityInMilliseconds * 1000);
        Key key = Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
    
        return Jwts.builder()
                .setClaims(claims)
                .setIssuedAt(now)
                .setExpiration(validity)
                .signWith(key, SignatureAlgorithm.HS256) 
                .compact();
    }

    /**
     * Extracts the token from the "Authorization" header.
     */
    public String resolveToken(ServerHttpRequest request) {
        String bearerToken = request.getHeaders().getFirst(authorizationHeader);
        if (bearerToken != null && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return bearerToken;
    }

    /**
     * Validates the token's signature and expiration.
     */
    public boolean validateToken(String token) {
        try {
            Key key = Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
            Jwts.parserBuilder()
                    .setSigningKey(key)
                    .build()
                    .parseClaimsJws(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            // Token is either expired, tampered with, or incorrectly formatted
            return false; 
        }
    }
    
    /**
     * Extracts the email (subject) from the token.
     */
    public String parseToken(String token) {
        Key key = Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
        return Jwts.parserBuilder()
                .setSigningKey(key)
                .build()
                .parseClaimsJws(token)
                .getBody()
                .getSubject();
    }
}