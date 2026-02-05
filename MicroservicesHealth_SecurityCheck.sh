#!/bin/bash
# Microservices Health & Security Check

echo "--- 1. Testing Connectivity to Gateway ---"
curl -s -o /dev/null -w "Gateway Status: %{http_code}\n" http://twitter.local/ui/v1/auth/registration/check -X POST -H "Content-Type: application/json" -d '{"email":"test@test.com"}'

echo -e "\n--- 2. Checking Secret Key Sync (Environment) ---"
echo "Gateway Secret: $(docker exec api-gateway env | grep AMAZON_TOKEN_SECRET)"
echo "User-Srv Secret: $(docker exec user-service env | grep AMAZON_TOKEN_SECRET)"

echo -e "\n--- 3. Testing Service Discovery (Eureka) ---"
curl -s http://localhost:8761/eureka/apps | grep -E "api-gateway|user-service" | sed 's/<[^>]*>//g'

echo -e "\n--- 4. Checking User Service directly from Gateway (Internal) ---"
docker exec api-gateway curl -s -o /dev/null -w "Direct User-Srv Status: %{http_code}\n" http://user-service:8001/ui/v1/user/token

echo -e "\n--- 5. Log Analysis (Looking for Signature Errors) ---"
docker logs user-service --tail 100 | grep -iE "exception|signature|jwt|error"
