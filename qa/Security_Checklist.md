# Security Testing Checklist

## 🔐 Чеклист безопасности для тестирования

Данный чеклист основан на OWASP Top 10 и специфичных рисках Node.js API.

---

## 1. Authentication Security

### JWT Token Security
- [ ] Токены содержат только необходимую информацию (не храним sensitive data)
- [ ] Токены подписаны с strong secret (минимум 256 бит)
- [ ] Access token expiration установлен (30 минут)
- [ ] Refresh token expiration установлен (30 дней)
- [ ] Невозможно использовать expired токен
- [ ] Невозможно изменить payload токена без invalidation
- [ ] Signature verification работает
- [ ] Token transmitted через Authorization header (не через URL)

**Тест-кейсы**: TC-JWT-001, TC-JWT-002, TC-JWT-003, TC-SEC-003

---

### Password Security
- [ ] Минимальная длина: 8 символов
- [ ] Требования: минимум 1 буква и 1 цифра
- [ ] Passwords хешируются с bcrypt
- [ ] Passwords никогда не возвращаются в API responses
- [ ] Passwords никогда не появляются в логах
- [ ] Password reset tokens one-time use
- [ ] Password reset tokens expire (10 минут)
- [ ] Нет password hints/recovery questions

**Тест-кейсы**: TC-AUTH-004, TC-AUTH-010, TC-AUTH-011

---

### Login Security
- [ ] Rate limiting на login endpoint (20/15 минут)
- [ ] Account lockout после N неудачных попыток (или rate limit)
- [ ] Generic error messages ("Invalid credentials", не "User not found")
- [ ] Timing attacks защита (constant-time comparison)
- [ ] No user enumeration возможности
- [ ] CAPTCHA для подозрительной активности (опционально)

**Тест-кейсы**: TC-AUTH-006, TC-AUTH-007, TC-AUTH-008

---

## 2. Authorization Security

### Role-Based Access Control (RBAC)
- [ ] ADMIN может выполнять все операции
- [ ] USER может читать/обновлять только свои данные
- [ ] USER НЕ может получить список всех пользователей
- [ ] USER НЕ может создавать/удалять роли
- [ ] USER НЕ может удалять других пользователей
- [ ] USER НЕ может изменить свой roleId
- [ ] Невозможно elevation of privilege через API

**Тест-кейсы**: TC-USER-002, TC-USER-004, TC-ROLE-002

---

### Insecure Direct Object Reference (IDOR)
- [ ] USER не может получить `/v1/users/OTHER_ID`
- [ ] USER не может обновить `/v1/users/OTHER_ID`
- [ ] USER не может удалить `/v1/users/OTHER_ID`
- [ ] Проверка ownership для всех ресурсов
- [ ] Authorization checks перед database queries

**Тест-кейсы**: TC-USER-004, E2E-SCENARIO-004

---

## 3. Input Validation

### Injection Attacks

**SQL Injection**:
- [ ] Все user inputs санитизированы
- [ ] Sequelize ORM используется (параметризованные запросы)
- [ ] No raw SQL queries с user input
- [ ] Проверено на всех text полях: email, name, description
- [ ] Special characters не вызывают SQL errors

**Тест payloads**:
```
' OR '1'='1
' OR '1'='1' --
'; DROP TABLE user; --
' UNION SELECT * FROM user--
```

**Тест-кейсы**: TC-SEC-001

---

**XSS (Cross-Site Scripting)**:
- [ ] xss-clean middleware активен
- [ ] HTML tags escaped в responses
- [ ] JavaScript code не выполняется
- [ ] Проверено на всех text полях
- [ ] Content-Type: application/json (не text/html)

**Тест payloads**:
```html
<script>alert('xss')</script>
<img src=x onerror=alert('xss')>
<svg onload=alert('xss')>
<iframe src="javascript:alert('xss')">
```

**Тест-кейсы**: TC-SEC-002

---

### Data Validation
- [ ] Email format validation
- [ ] Password strength validation
- [ ] Required fields validation
- [ ] Data type validation (number, string, etc.)
- [ ] Length restrictions (min, max)
- [ ] Enum validation (для roleId, status, etc.)
- [ ] No additional fields accepted (или ignored safely)

**Тест-кейсы**: TC-AUTH-003, TC-AUTH-004, TC-VAL-001, TC-VAL-002, TC-VAL-003

---

## 4. Session Management

### Token Management
- [ ] Access tokens короткоживущие (30 минут)
- [ ] Refresh tokens долгоживущие (30 дней)
- [ ] Refresh token rotation реализован (опционально)
- [ ] Token revocation mechanism (logout)
- [ ] Tokens stored securely на клиенте (не в localStorage)
- [ ] httpOnly cookies для tokens (если используются)

**Тест-кейсы**: TC-JWT-003, TC-JWT-004, E2E-SCENARIO-007

---

### Cookie Security (если используются)
- [ ] httpOnly flag установлен
- [ ] secure flag в production (HTTPS only)
- [ ] SameSite attribute установлен
- [ ] Cookie expiration настроен
- [ ] No sensitive data в cookies

---

## 5. API Security

### HTTP Security Headers

**Helmet middleware** (проверить наличие headers):
- [ ] X-Content-Type-Options: nosniff
- [ ] X-Frame-Options: DENY
- [ ] X-XSS-Protection: 1; mode=block
- [ ] Strict-Transport-Security (если HTTPS)
- [ ] Content-Security-Policy
- [ ] Referrer-Policy

**Команда проверки**:
```bash
curl -I http://localhost:3000/v1/users
```

**Тест-кейсы**: TC-MISC-001

---

### CORS Configuration
- [ ] CORS настроен appropriately
- [ ] В production: конкретные origins (не *)
- [ ] credentials: true только если нужно
- [ ] Правильные allowed methods
- [ ] Правильные allowed headers

**Тест-кейсы**: TC-API-003

---

### Rate Limiting
- [ ] Rate limiting на auth endpoints
- [ ] В production mode активен
- [ ] Лимиты адекватны (20 req / 15 min)
- [ ] skipSuccessfulRequests: true
- [ ] Правильные error messages (429)

**Тест-кейсы**: TC-AUTH-008, TC-SEC-004

---

### Request Size Limits
- [ ] Body size limit установлен (100kb)
- [ ] Защита от memory exhaustion
- [ ] Очень большие payloads отклоняются
- [ ] Proper error handling для больших requests

**Тест-кейсы**: TC-API-005

---

## 6. Data Security

### Sensitive Data Handling
- [ ] Passwords никогда не в plain text
- [ ] Passwords хешируются перед сохранением
- [ ] Passwords не возвращаются в API responses
- [ ] Passwords не в логах
- [ ] JWT secrets в environment variables (не в коде)
- [ ] Database credentials в .env (не в коде)
- [ ] .env в .gitignore

---

### Data Exposure
- [ ] Minimal data в API responses (только необходимое)
- [ ] No internal IDs/paths в error messages
- [ ] No stack traces в production
- [ ] No database errors detail в responses
- [ ] Generic error messages для authentication failures

**Тест-кейсы**: TC-ERR-003

---

### Database Security
- [ ] Database credentials secure
- [ ] Database не exposed напрямую (только через API)
- [ ] Connection string не в логах
- [ ] SQL queries параметризованные
- [ ] No mass assignment vulnerabilities
- [ ] CASCADE deletes контролируемые

**Тест-кейсы**: TC-SEC-001, TC-ROLE-004

---

## 7. Business Logic Security

### Authorization Bypass
- [ ] Невозможно изменить свой roleId через API
- [ ] USER не может выполнять ADMIN операции
- [ ] Proper permission checks на каждом endpoint
- [ ] Authorization перед database operations
- [ ] No broken access control

**Тест-кейсы**: TC-USER-002, TC-USER-004, TC-ROLE-002

---

### Data Integrity
- [ ] Email uniqueness enforced
- [ ] Foreign key constraints работают
- [ ] Cascade deletes понятны и безопасны
- [ ] Transaction support для критических операций
- [ ] No race conditions в concurrent operations

**Тест-кейсы**: TC-AUTH-002, TC-USER-006, TC-ROLE-004, E2E-SCENARIO-005

---

## 8. Infrastructure Security

### Environment Configuration
- [ ] Different JWT_SECRET для разных environments
- [ ] Production credentials отличаются от dev/staging
- [ ] .env файл не в git
- [ ] Environment variables validation при старте
- [ ] No hardcoded secrets в коде

---

### Network Security
- [ ] HTTPS enforced в production
- [ ] TLS 1.2+ только
- [ ] No insecure protocols
- [ ] Firewall rules настроены
- [ ] Database не exposed публично

---

### Dependencies Security
- [ ] npm audit passed (0 critical, 0 high)
- [ ] Dependencies регулярно обновляются
- [ ] No known vulnerabilities в packages
- [ ] Dependabot или Snyk настроен
- [ ] License compliance проверен

**Команды**:
```bash
npm audit
yarn audit
snyk test
```

---

## 9. Error Handling Security

### Information Disclosure
- [ ] Stack traces только в development
- [ ] Generic error messages в production
- [ ] No internal paths в errors
- [ ] No database schema info в errors
- [ ] No sensitive data в error logs

**Тест-кейсы**: TC-ERR-002, TC-ERR-003

---

### Error Logging
- [ ] Errors залогированы properly
- [ ] Sensitive data filtered из логов
- [ ] Log files secured (access control)
- [ ] Log rotation настроен
- [ ] Monitoring для critical errors

---

## 10. API Versioning & Deprecation

### Versioning
- [ ] API versioned (/v1/)
- [ ] Breaking changes требуют новой версии
- [ ] Deprecated endpoints documented
- [ ] Migration guides для clients

---

## 11. Compliance (если применимо)

### GDPR (для EU users)
- [ ] User consent mechanism
- [ ] Right to be forgotten (delete user)
- [ ] Data export capability
- [ ] Privacy policy
- [ ] Data retention policy
- [ ] Audit logging

### OWASP Top 10 (2021)

- [ ] **A01: Broken Access Control** → RBAC tests
- [ ] **A02: Cryptographic Failures** → Password hashing, JWT
- [ ] **A03: Injection** → SQL Injection tests
- [ ] **A04: Insecure Design** → Architecture review
- [ ] **A05: Security Misconfiguration** → Headers, CORS, Rate limiting
- [ ] **A06: Vulnerable Components** → npm audit
- [ ] **A07: Authentication Failures** → Auth tests
- [ ] **A08: Software and Data Integrity** → Dependencies, tampering
- [ ] **A09: Logging Failures** → Winston, Morgan setup
- [ ] **A10: SSRF** → N/A (нет external requests из user input)

---

## 12. Penetration Testing Scenarios

### Manual Pen Testing

**Session 1: Authentication Attacks** (2 часа)
- [ ] Brute force login attempts
- [ ] Password spraying
- [ ] Credential stuffing
- [ ] Session fixation
- [ ] Session hijacking

**Session 2: Authorization Attacks** (2 часа)
- [ ] Privilege escalation (USER → ADMIN)
- [ ] IDOR (Insecure Direct Object Reference)
- [ ] Broken access control
- [ ] Missing function level access control

**Session 3: Injection Attacks** (2 часа)
- [ ] SQL Injection (все endpoints)
- [ ] NoSQL Injection (N/A, используется SQL)
- [ ] Command Injection (если есть exec)
- [ ] LDAP Injection (N/A)
- [ ] XPath Injection (N/A)

**Session 4: Data Validation** (1 час)
- [ ] XSS в всех text полях
- [ ] XXE (XML External Entity) - N/A, нет XML
- [ ] File upload vulnerabilities - N/A, нет uploads
- [ ] Buffer overflow в string fields

**Session 5: Business Logic** (2 часа)
- [ ] Race conditions
- [ ] Mass assignment
- [ ] Parameter tampering
- [ ] Forced browsing

---

## 13. Security Tools Checklist

### Automated Scanners

**OWASP ZAP**:
```bash
# Baseline scan
docker run -t owasp/zap2docker-stable zap-baseline.py \
  -t http://localhost:3000 \
  -r zap-report.html

# Проверить отчет
- [ ] 0 High risk alerts
- [ ] 0 Medium risk alerts (или justified)
```

**npm audit**:
```bash
npm audit

# Проверить:
- [ ] 0 Critical vulnerabilities
- [ ] 0 High vulnerabilities
```

**Snyk**:
```bash
snyk test

# Проверить:
- [ ] No critical issues
- [ ] License compliance OK
```

---

### Manual Tools

**Burp Suite**:
- [ ] Proxy traffic через Burp
- [ ] Интерпретировать requests/responses
- [ ] Manipulate requests
- [ ] Replay attacks
- [ ] Fuzzing

**SQLMap**:
```bash
# Test SQL injection
sqlmap -u "http://localhost:3000/v1/auth/login" \
  --data='{"email":"test","password":"test"}' \
  --method=POST \
  --level=5 \
  --risk=3

# Проверить:
- [ ] No SQL injection vulnerabilities found
```

**Postman** (для manual testing):
- [ ] Collection создана
- [ ] Security test cases включены
- [ ] Negative scenarios покрыты

---

## 14. Security Test Results Template

### Vulnerability Report

```markdown
## Security Test Report

**Date**: _______________
**Tester**: _______________
**Environment**: Dev/Staging/Production
**Tools Used**: OWASP ZAP, npm audit, Manual testing

### Summary

| Category | Tested | Vulnerabilities Found | Critical | High | Medium | Low |
|----------|--------|----------------------|----------|------|--------|-----|
| Authentication | ✅ | ___ | ___ | ___ | ___ | ___ |
| Authorization | ✅ | ___ | ___ | ___ | ___ | ___ |
| Input Validation | ✅ | ___ | ___ | ___ | ___ | ___ |
| Session Management | ✅ | ___ | ___ | ___ | ___ | ___ |
| Cryptography | ✅ | ___ | ___ | ___ | ___ | ___ |
| Error Handling | ✅ | ___ | ___ | ___ | ___ | ___ |
| Configuration | ✅ | ___ | ___ | ___ | ___ | ___ |
| Dependencies | ✅ | ___ | ___ | ___ | ___ | ___ |

### Critical Findings
[Список critical уязвимостей]

### Recommendations
[Рекомендации по исправлению]

### Sign-off
[ ] ✅ Approved for production (0 critical, 0 high)
[ ] ⚠️ Approved with conditions
[ ] ❌ Not approved
```

---

## 15. Secure Coding Practices Verification

### Code Review Checklist

**Authentication & Authorization**:
- [ ] Нет hardcoded credentials
- [ ] Нет hardcoded JWT secrets
- [ ] Permission checks на каждом protected endpoint
- [ ] Proper error handling (не раскрывать implementation details)

**Data Handling**:
- [ ] User input validated перед использованием
- [ ] Output encoded when returned
- [ ] Sensitive data не логируется
- [ ] Passwords хешируются перед сохранением

**Database**:
- [ ] Только ORM methods (no raw queries)
- [ ] Если raw queries - параметризованные
- [ ] Transaction support где нужно
- [ ] Proper error handling для DB errors

**Dependencies**:
- [ ] Известные уязвимости отсутствуют
- [ ] Dependencies pinned versions
- [ ] Regular updates

**Configuration**:
- [ ] Secrets в environment variables
- [ ] .env в .gitignore
- [ ] Different configs для разных environments

---

## 16. Incident Response Plan

### При обнаружении security vulnerability

**Severity: Critical**

**Немедленные действия** (в течение 1 часа):
1. [ ] Notify security team и Engineering Manager
2. [ ] Assess impact и exposure
3. [ ] Determine если exploitation уже произошла
4. [ ] Если production affected - hotfix или rollback
5. [ ] Block attack vectors (firewall rules, etc.)

**Краткосрочные** (в течение 24 часов):
1. [ ] Develop и test fix
2. [ ] Deploy fix to production
3. [ ] Verify fix работает
4. [ ] Post-mortem analysis
5. [ ] Update security documentation

**Долгосрочные**:
1. [ ] Root cause analysis
2. [ ] Process improvements
3. [ ] Additional tests для prevention
4. [ ] Team training

---

## 17. Security Testing Schedule

### Daily
- [ ] npm audit check
- [ ] Review любых security-related code changes

### Weekly
- [ ] Manual security testing session (1-2 часа)
- [ ] Review authentication logs для suspicious activity
- [ ] Check rate limiting metrics

### Monthly
- [ ] Full security scan (OWASP ZAP)
- [ ] Dependency audit (Snyk)
- [ ] Review и update security documentation
- [ ] Security-focused code review

### Quarterly
- [ ] External penetration testing (если бюджет позволяет)
- [ ] Security training для команды
- [ ] Threat model review
- [ ] Compliance audit

### Before Each Release
- [ ] Full security test suite
- [ ] Code review с focus на security
- [ ] npm audit
- [ ] Verify all security controls

---

## 18. Security Metrics

### Key Performance Indicators

**Preventive Metrics**:
- Time to patch vulnerabilities: < 7 дней для high, < 1 день для critical
- Dependency vulnerabilities: 0 critical, 0 high
- Security test coverage: > 90%
- Security training completion: 100% команды

**Detective Metrics**:
- Failed authentication attempts per day: monitor
- Authorization denials per day: monitor
- Rate limiting triggers per hour: monitor
- Unusual API usage patterns: alert

**Response Metrics**:
- Incident detection time: < 1 час
- Incident response time: < 4 часа
- Incident resolution time: < 24 часа

---

## 19. Security Documentation

### Must Have Documents

- [x] Security checklist (этот документ)
- [x] Threat model (в Failure Points документе)
- [ ] Incident response plan (добавить детальный)
- [ ] Security training materials
- [ ] Vulnerability disclosure policy
- [ ] Security contact information

---

## 20. Quick Security Test (15 минут)

### Быстрая проверка безопасности перед релизом

```bash
# 1. Authentication
curl -X POST http://localhost:3000/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"'\'' OR '\''1'\''='\''1","password":"x"}'
# Expected: 400 или 401, НЕ 200

# 2. Authorization
curl -X GET http://localhost:3000/v1/users
# Expected: 401 (no token)

# 3. XSS
curl -X POST http://localhost:3000/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"<script>alert(1)</script>","email":"xss@test.com","password":"Pass123","roleId":2}'
# Expected: Name should be escaped

# 4. JWT Manipulation
curl -X GET http://localhost:3000/v1/users \
  -H "Authorization: Bearer fake.token.here"
# Expected: 401

# 5. Rate Limiting (production only)
# Run 21 failed logins
for i in {1..21}; do
  curl -X POST http://localhost:3000/v1/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}';
done
# Expected: 21st should return 429

# 6. npm audit
npm audit
# Expected: 0 critical, 0 high

# 7. Security headers
curl -I http://localhost:3000/v1/docs | grep -i "x-"
# Expected: X-Frame-Options, X-Content-Type-Options, etc.
```

**Pass criteria**: Все 7 проверок прошли успешно

---

## ✅ Final Security Sign-off

### Pre-Production Security Checklist

**Обязательно перед production release**:

- [ ] Все security test cases passed
- [ ] OWASP ZAP scan: 0 high risk
- [ ] npm audit: 0 critical, 0 high
- [ ] Manual pen testing completed
- [ ] Code review с security focus completed
- [ ] All critical failure points addressed
- [ ] Incident response plan готов
- [ ] Monitoring и alerting для security events настроены
- [ ] Security team sign-off получен

**Security Lead**: ___________________  
**Signature**: ___________________  
**Date**: ___________________  

---

## 📚 References

### OWASP Resources
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP API Security Top 10](https://owasp.org/www-project-api-security/)
- [OWASP Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)

### Node.js Security
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [Helmet.js Documentation](https://helmetjs.github.io/)

### Testing Tools
- [OWASP ZAP](https://www.zaproxy.org/)
- [Burp Suite](https://portswigger.net/burp)
- [SQLMap](https://sqlmap.org/)
- [Snyk](https://snyk.io/)

---

**Версия**: 1.0  
**Последнее обновление**: 31 марта 2026  
**Следующий review**: После каждого релиза  
**Owner**: Security & QA Team
