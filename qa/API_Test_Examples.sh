#!/bin/bash

# ========================================
# API Test Examples - Node API PostgreSQL
# ========================================
# Быстрые примеры для тестирования API
# Использование: bash API_Test_Examples.sh
# Или копируйте отдельные команды
# ========================================

# Настройки
BASE_URL="http://localhost:3000"
CONTENT_TYPE="Content-Type: application/json"

# Цвета для вывода
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "================================================"
echo "  Node API PostgreSQL - API Test Examples"
echo "================================================"
echo ""

# ========================================
# AUTHENTICATION TESTS
# ========================================

echo -e "${YELLOW}=== AUTHENTICATION TESTS ===${NC}"
echo ""

# TC-AUTH-001: Register new user
echo -e "${GREEN}1. Register New User (TC-AUTH-001)${NC}"
curl -X POST "$BASE_URL/v1/auth/register" \
  -H "$CONTENT_TYPE" \
  -d '{
    "name": "Test User",
    "email": "test_'$(date +%s)'@example.com",
    "password": "Password123",
    "roleId": 2
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# TC-AUTH-002: Register with existing email
echo -e "${GREEN}2. Register with Existing Email (TC-AUTH-002)${NC}"
echo "Expected: 400 Bad Request"
curl -X POST "$BASE_URL/v1/auth/register" \
  -H "$CONTENT_TYPE" \
  -d '{
    "name": "Another User",
    "email": "existing@example.com",
    "password": "Password123",
    "roleId": 2
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# TC-AUTH-005: Login
echo -e "${GREEN}3. Login (TC-AUTH-005)${NC}"
echo "Сохраняем токен в переменную..."
LOGIN_RESPONSE=$(curl -X POST "$BASE_URL/v1/auth/login" \
  -H "$CONTENT_TYPE" \
  -d '{
    "email": "testuser@example.com",
    "password": "Password123"
  }' \
  -s)

echo "$LOGIN_RESPONSE" | jq .

# Извлечь access token
ACCESS_TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.tokens.access.token')
USER_ID=$(echo "$LOGIN_RESPONSE" | jq -r '.user.id')

if [ "$ACCESS_TOKEN" != "null" ] && [ "$ACCESS_TOKEN" != "" ]; then
  echo -e "${GREEN}✅ Token получен: ${ACCESS_TOKEN:0:20}...${NC}"
  export ACCESS_TOKEN
  export USER_ID
else
  echo -e "${RED}❌ Не удалось получить токен${NC}"
fi

echo ""
read -p "Press Enter to continue..."
echo ""

# TC-AUTH-006: Login with wrong password
echo -e "${GREEN}4. Login with Wrong Password (TC-AUTH-006)${NC}"
echo "Expected: 401 Unauthorized"
curl -X POST "$BASE_URL/v1/auth/login" \
  -H "$CONTENT_TYPE" \
  -d '{
    "email": "testuser@example.com",
    "password": "WrongPassword123"
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# TC-AUTH-009: Forgot password
echo -e "${GREEN}5. Forgot Password (TC-AUTH-009)${NC}"
curl -X POST "$BASE_URL/v1/auth/forgot-password" \
  -H "$CONTENT_TYPE" \
  -d '{
    "email": "testuser@example.com"
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# ========================================
# USER TESTS
# ========================================

echo -e "${YELLOW}=== USER MANAGEMENT TESTS ===${NC}"
echo ""

# TC-JWT-001: Access without token
echo -e "${GREEN}6. Get Users Without Token (TC-JWT-001)${NC}"
echo "Expected: 401 Unauthorized"
curl -X GET "$BASE_URL/v1/users" \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# TC-USER-003: Get own user data
if [ ! -z "$ACCESS_TOKEN" ]; then
  echo -e "${GREEN}7. Get Own User Data (TC-USER-003)${NC}"
  curl -X GET "$BASE_URL/v1/users/$USER_ID" \
    -H "Authorization: Bearer $ACCESS_TOKEN" \
    -w "\nHTTP Status: %{http_code}\n" \
    -s | jq .
  
  echo ""
  read -p "Press Enter to continue..."
  echo ""
fi

# TC-USER-005: Update own profile
if [ ! -z "$ACCESS_TOKEN" ]; then
  echo -e "${GREEN}8. Update Own Profile (TC-USER-005)${NC}"
  curl -X PATCH "$BASE_URL/v1/users/$USER_ID" \
    -H "Authorization: Bearer $ACCESS_TOKEN" \
    -H "$CONTENT_TYPE" \
    -d '{
      "name": "Updated Test User"
    }' \
    -w "\nHTTP Status: %{http_code}\n" \
    -s | jq .
  
  echo ""
  read -p "Press Enter to continue..."
  echo ""
fi

# ========================================
# SECURITY TESTS
# ========================================

echo -e "${YELLOW}=== SECURITY TESTS ===${NC}"
echo ""

# TC-SEC-001: SQL Injection
echo -e "${GREEN}9. SQL Injection Test (TC-SEC-001)${NC}"
echo "Expected: 400 or 401, not 200"
curl -X POST "$BASE_URL/v1/auth/login" \
  -H "$CONTENT_TYPE" \
  -d '{
    "email": "'"'"' OR '"'"'1'"'"'='"'"'1",
    "password": "anything"
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# TC-SEC-002: XSS Test
echo -e "${GREEN}10. XSS Test (TC-SEC-002)${NC}"
echo "Expected: Script should be escaped"
curl -X POST "$BASE_URL/v1/auth/register" \
  -H "$CONTENT_TYPE" \
  -d '{
    "name": "<script>alert('"'"'xss'"'"')</script>",
    "email": "xss_'$(date +%s)'@example.com",
    "password": "Password123",
    "roleId": 2
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# TC-JWT-002: Invalid token
echo -e "${GREEN}11. Access with Invalid Token (TC-JWT-002)${NC}"
echo "Expected: 401 Unauthorized"
curl -X GET "$BASE_URL/v1/users" \
  -H "Authorization: Bearer invalid.token.here" \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# ========================================
# VALIDATION TESTS
# ========================================

echo -e "${YELLOW}=== VALIDATION TESTS ===${NC}"
echo ""

# TC-VAL-001: Empty body
echo -e "${GREEN}12. Empty Request Body (TC-VAL-001)${NC}"
echo "Expected: 400 Bad Request with validation errors"
curl -X POST "$BASE_URL/v1/auth/register" \
  -H "$CONTENT_TYPE" \
  -d '{}' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# TC-AUTH-004: Weak password
echo -e "${GREEN}13. Weak Password (TC-AUTH-004)${NC}"
echo "Expected: 400 with password validation error"
curl -X POST "$BASE_URL/v1/auth/register" \
  -H "$CONTENT_TYPE" \
  -d '{
    "name": "Test User",
    "email": "weak_'$(date +%s)'@example.com",
    "password": "weak",
    "roleId": 2
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# TC-AUTH-003: Invalid email
echo -e "${GREEN}14. Invalid Email (TC-AUTH-003)${NC}"
echo "Expected: 400 with email validation error"
curl -X POST "$BASE_URL/v1/auth/register" \
  -H "$CONTENT_TYPE" \
  -d '{
    "name": "Test User",
    "email": "not-an-email",
    "password": "Password123",
    "roleId": 2
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# ========================================
# API GENERAL TESTS
# ========================================

echo -e "${YELLOW}=== API GENERAL TESTS ===${NC}"
echo ""

# TC-API-001: Non-existent endpoint
echo -e "${GREEN}15. Non-existent Endpoint (TC-API-001)${NC}"
echo "Expected: 404 Not Found"
curl -X GET "$BASE_URL/v1/nonexistent" \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | jq .

echo ""
read -p "Press Enter to continue..."
echo ""

# TC-DOC-001: Swagger UI
echo -e "${GREEN}16. Swagger UI Check (TC-DOC-001)${NC}"
echo "Expected: 200 with HTML"
curl -X GET "$BASE_URL/v1/docs" \
  -w "\nHTTP Status: %{http_code}\n" \
  -s | head -20

echo ""
echo -e "${GREEN}✅ Swagger UI доступен на: $BASE_URL/v1/docs${NC}"
echo ""

# ========================================
# SUMMARY
# ========================================

echo ""
echo "================================================"
echo -e "  ${GREEN}Тестирование завершено!${NC}"
echo "================================================"
echo ""
echo "Выполнено тестов: 16"
echo ""
echo "Следующие шаги:"
echo "1. Проверить results выше"
echo "2. Записать результаты в Test_Tracking.csv"
echo "3. Создать bug reports для failed tests"
echo "4. Продолжить с оставшимися тест-кейсами"
echo ""
echo "Полная документация: qa/README.md"
echo "Все тест-кейсы: qa/03_Test_Cases.md"
echo ""

# ========================================
# HELPER FUNCTIONS
# ========================================

# Раскомментируйте для использования отдельных функций

# function test_register() {
#   curl -X POST "$BASE_URL/v1/auth/register" \
#     -H "$CONTENT_TYPE" \
#     -d '{
#       "name": "'"$1"'",
#       "email": "'"$2"'",
#       "password": "'"$3"'",
#       "roleId": '"$4"'
#     }' -s | jq .
# }

# function test_login() {
#   curl -X POST "$BASE_URL/v1/auth/login" \
#     -H "$CONTENT_TYPE" \
#     -d '{
#       "email": "'"$1"'",
#       "password": "'"$2"'"
#     }' -s | jq .
# }

# function test_get_users() {
#   curl -X GET "$BASE_URL/v1/users" \
#     -H "Authorization: Bearer $1" \
#     -s | jq .
# }

# Использование:
# test_register "John Doe" "john@test.com" "Password123" 2
# test_login "john@test.com" "Password123"
# test_get_users "$ACCESS_TOKEN"
