# План тестирования

## Общая информация

**Проект**: Node API PostgreSQL  
**Версия**: 1.0.0  
**Дата создания**: 31 марта 2026  
**QA Lead**: [Имя]  
**Статус**: Актуальный

---

## 1. Цели тестирования

### Основные цели
1. Проверить корректность работы всех API endpoints
2. Убедиться в надежности системы аутентификации и авторизации
3. Выявить уязвимости безопасности
4. Проверить производительность под нагрузкой
5. Валидировать обработку ошибок и граничных случаев
6. Гарантировать соответствие требованиям ТЗ

### Критерии успеха
- ✅ 100% критических тест-кейсов пройдено
- ✅ 95%+ всех тест-кейсов пройдено
- ✅ 0 critical bugs открыто
- ✅ 0 high severity security уязвимостей
- ✅ Performance требования выполнены

---

## 2. Scope (Область тестирования)

### В scope

#### 2.1 Функциональное тестирование
- ✅ Authentication endpoints (register, login, forgot-password, reset-password)
- ✅ User management endpoints (CRUD operations)
- ✅ Role management endpoints (CRUD operations)
- ✅ Role-based access control (RBAC)
- ✅ JWT token generation и validation
- ✅ Input validation (Joi schemas)
- ✅ Error handling и error responses
- ✅ Pagination и filtering
- ✅ Sorting функциональность

#### 2.2 Нефункциональное тестирование
- ✅ Security testing (SQL Injection, XSS, JWT manipulation)
- ✅ Performance testing (response time, throughput)
- ✅ Load testing (concurrent users)
- ✅ Rate limiting
- ✅ CORS headers

#### 2.3 Интеграционное тестирование
- ✅ Integration с PostgreSQL
- ✅ Sequelize ORM operations
- ✅ Email service integration (forgot-password flow)
- ✅ Middleware chain (jwt, validation, error handling)

#### 2.4 API тестирование
- ✅ HTTP methods (GET, POST, PATCH, DELETE)
- ✅ Request headers validation
- ✅ Response status codes
- ✅ Response body structure
- ✅ JSON format validation

### Out of scope
- ❌ Frontend тестирование (нет frontend)
- ❌ Mobile app тестирование (нет mobile app)
- ❌ Cross-browser testing (это backend API)
- ❌ Accessibility testing (нет UI)
- ❌ Локализация (только английский)
- ❌ Third-party services (кроме SMTP)

---

## 3. Типы тестирования

### 3.1 Smoke Testing
**Цель**: Проверить базовую работоспособность

**Тест-кейсы**:
- Приложение запускается без ошибок
- Подключение к PostgreSQL успешно
- Swagger UI доступен
- Health check endpoint работает (если есть)

**Частота**: После каждого деплоя

---

### 3.2 Functional Testing
**Цель**: Проверить функциональность согласно требованиям

**Модули**:
- Authentication (регистрация, логин, восстановление пароля)
- User management (CRUD)
- Role management (CRUD)
- Authorization (RBAC)
- Validation

**Частота**: После каждого изменения функциональности

---

### 3.3 Integration Testing
**Цель**: Проверить взаимодействие компонентов

**Области**:
- API → Database
- Authentication → Authorization
- Controllers → Services → Models
- Email service integration

**Частота**: Ежедневно (в рамках regression suite)

---

### 3.4 Security Testing
**Цель**: Выявить уязвимости безопасности

**Типы атак**:
- SQL Injection
- XSS (Cross-Site Scripting)
- JWT token manipulation
- Brute force attacks
- Elevation of privilege
- Rate limiting bypass
- Session hijacking
- CSRF (если применимо)

**Инструменты**:
- OWASP ZAP
- Burp Suite
- SQLMap
- Manual testing

**Частота**: Перед каждым релизом, после security-related изменений

---

### 3.5 Performance Testing
**Цель**: Проверить производительность системы

**Метрики**:
- Response time (среднее, 95p, 99p)
- Throughput (requests per second)
- Error rate
- CPU и Memory usage
- Database connections usage

**Сценарии**:
- Load testing: 100-500 concurrent users
- Stress testing: увеличение нагрузки до failure point
- Spike testing: резкие скачки нагрузки
- Soak testing: длительная средняя нагрузка (memory leaks)

**Инструменты**:
- Apache JMeter
- k6
- Artillery
- Gatling

**Частота**: Перед major releases, после performance-related изменений

---

### 3.6 API Testing
**Цель**: Проверить REST API контракт

**Проверки**:
- Корректные HTTP status codes
- Response schema validation
- Request validation
- Headers validation
- Content-Type handling
- API versioning (/v1/)

**Инструменты**:
- Postman + Newman
- REST Client
- Supertest
- Swagger validation

**Частота**: При каждом изменении API

---

### 3.7 Regression Testing
**Цель**: Убедиться, что новые изменения не сломали существующий функционал

**Regression Suite** (автоматизировать приоритетно):
- Critical user flows (login → get user → update → delete)
- Authentication и authorization
- Basic CRUD operations
- Validation rules
- Error handling

**Частота**: После каждого изменения кода

---

### 3.8 Exploratory Testing
**Цель**: Найти неожиданные баги через исследование

**Подход**:
- Session-based test management
- Time-boxed sessions (1-2 часа)
- Фокус на edge cases и unusual inputs

**Частота**: 1-2 раза в спринт

---

## 4. Тестовые данные

### 4.1 Подготовка тестовых данных

**Roles**:
```sql
INSERT INTO role (id, name, description) VALUES 
(1, 'admin', 'Administrator role'),
(2, 'user', 'Regular user role');
```

**Users**:
```sql
INSERT INTO user (name, email, password, role_id) VALUES
('Admin User', 'admin@test.com', 'hashed_password', 1),
('Test User 1', 'user1@test.com', 'hashed_password', 2),
('Test User 2', 'user2@test.com', 'hashed_password', 2);
```

**Использование seeders**:
```bash
npx sequelize-cli db:seed:all
```

### 4.2 Тестовые аккаунты

| Email | Password | Role | Использование |
|-------|----------|------|---------------|
| admin@test.com | Admin123 | ADMIN | Тестирование admin функций |
| user1@test.com | User123 | USER | Позитивные сценарии USER |
| user2@test.com | User123 | USER | Тестирование доступа к чужим данным |

### 4.3 Data cleanup strategy

**После каждого test suite**:
```bash
# Откат всех seeders
npx sequelize-cli db:seed:undo:all

# Откат миграций (если нужно)
npx sequelize-cli db:migrate:undo:all

# Повторное применение
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
```

---

## 5. Тестовое окружение

### 5.1 Окружения

#### Development Environment
- **URL**: http://localhost:3000
- **Database**: PostgreSQL local instance
- **NODE_ENV**: development
- **Использование**: Разработка и первичное тестирование
- **Особенности**: 
  - Stack traces в ответах
  - Verbose logging
  - Нет rate limiting

#### Staging Environment
- **URL**: https://staging-api.yourapp.com
- **Database**: Staging PostgreSQL
- **NODE_ENV**: production
- **Использование**: Pre-production тестирование
- **Особенности**: 
  - Максимально близко к production
  - Rate limiting включен
  - Production-like data

#### Production Environment
- **URL**: https://api.yourapp.com
- **Database**: Production PostgreSQL
- **NODE_ENV**: production
- **Использование**: Smoke testing после деплоя
- **Особенности**: 
  - Только smoke tests
  - Minimal logging в ответах
  - Rate limiting

### 5.2 Системные требования

**Минимальные**:
- Node.js >= 12.0.0
- PostgreSQL >= 10
- RAM: 512MB
- CPU: 1 core

**Рекомендуемые**:
- Node.js >= 14 (LTS)
- PostgreSQL >= 13
- RAM: 2GB
- CPU: 2+ cores

---

## 6. Стратегия тестирования

### 6.1 Приоритизация

#### P0 - Критический (должны пройти перед релизом)
- Аутентификация (login, register)
- JWT token validation
- Authorization (ADMIN vs USER)
- SQL Injection защита
- Basic CRUD operations

#### P1 - Высокий (должны пройти перед production)
- Все validation rules
- Error handling
- Rate limiting
- Password policies
- Email notifications

#### P2 - Средний (желательно перед production)
- Pagination
- Filtering и sorting
- Forgot/reset password flow
- Swagger documentation

#### P3 - Низкий (можно отложить)
- Edge cases
- Performance optimization
- Дополнительные features

### 6.2 Подход к тестированию

**Phase 1: Unit Testing** (TODO - нужно добавить)
- Тестирование отдельных функций и методов
- Services и utils тестируются изолированно
- Mocking database и external dependencies

**Phase 2: Integration Testing**
- API endpoints тестируются с реальной БД
- Middleware chain проверяется
- End-to-end flows

**Phase 3: System Testing**
- Полная система в сборе
- Все компоненты интегрированы
- Реальные данные (или близкие к реальным)

**Phase 4: Acceptance Testing**
- Проверка соответствия бизнес-требованиям
- User acceptance scenarios
- Sign-off от stakeholders

---

## 7. Расписание тестирования

### 7.1 Daily Activities
- Smoke tests для dev environment
- Регрессионное тестирование новых features
- Bug fixing verification
- Code review и static analysis

### 7.2 Weekly Activities
- Полный regression suite
- Security scan (npm audit)
- Performance baseline check
- Exploratory testing sessions

### 7.3 Before Release
- Full test suite execution
- Security testing (OWASP)
- Load testing
- Documentation review
- Smoke tests в staging
- Final acceptance testing

### 7.4 After Release
- Smoke tests в production
- Monitoring и alerting проверка
- Post-deployment verification
- Performance monitoring

---

## 8. Ресурсы

### 8.1 Команда

| Роль | Количество | Ответственность |
|------|------------|-----------------|
| QA Lead | 1 | План тестирования, координация |
| QA Engineer | 2-3 | Выполнение тест-кейсов, автоматизация |
| Security Tester | 1 (part-time) | Security testing |
| Performance Tester | 1 (part-time) | Load и performance testing |

### 8.2 Инструменты

**Обязательные**:
- Postman / Newman (API testing)
- Git (version control)
- PostgreSQL client (pgAdmin / DBeaver)

**Рекомендуемые**:
- Jest + Supertest (test automation)
- OWASP ZAP (security)
- JMeter / k6 (performance)
- Jira / Linear (bug tracking)

---

## 9. Метрики качества

### 9.1 Test Metrics

**Test Coverage Metrics**:
- Total test cases: XX
- Test cases executed: XX
- Test cases passed: XX (XX%)
- Test cases failed: XX (XX%)
- Test cases blocked: XX (XX%)

**Defect Metrics**:
- Total defects found: XX
- Critical defects: XX
- High priority defects: XX
- Medium priority defects: XX
- Low priority defects: XX
- Defects fixed: XX
- Defect fix rate: XX%

**Code Coverage** (когда unit tests будут добавлены):
- Line coverage: > 80%
- Branch coverage: > 70%
- Function coverage: > 90%

### 9.2 Quality Gates

**Gate 1: Development Complete**
- ✅ All features implemented
- ✅ Unit tests written (TODO)
- ✅ No linting errors
- ✅ Code reviewed

**Gate 2: Ready for Testing**
- ✅ Application deployable
- ✅ Database migrations ready
- ✅ Test environment configured
- ✅ Swagger docs updated

**Gate 3: Testing Complete**
- ✅ All P0 и P1 test cases passed
- ✅ All critical bugs fixed
- ✅ Security scan passed
- ✅ Performance testing passed

**Gate 4: Ready for Production**
- ✅ All gates 1-3 passed
- ✅ Staging smoke tests passed
- ✅ Rollback plan prepared
- ✅ Monitoring configured

---

## 10. Области тестирования (Test Areas)

### 10.1 API Endpoints Testing

#### Authentication Endpoints
- **Количество endpoints**: 4
- **Приоритет**: P0 (Критический)
- **Тест-кейсы**: TC-AUTH-001 до TC-AUTH-011
- **Coverage**: 100% требуется

#### User Management Endpoints
- **Количество endpoints**: 5
- **Приоритет**: P0 (Критический)
- **Тест-кейсы**: TC-USER-001 до TC-USER-011
- **Coverage**: 100% требуется

#### Role Management Endpoints
- **Количество endpoints**: 5
- **Приоритет**: P1 (Высокий)
- **Тест-кейсы**: TC-ROLE-001 до TC-ROLE-004
- **Coverage**: 90% требуется

### 10.2 Security Testing

#### Authentication Security
- JWT token validation
- Token expiration
- Token refresh mechanism
- Password hashing verification

#### Authorization Security
- RBAC implementation
- Permission checks
- Access control bypass attempts
- Elevation of privilege testing

#### Input Security
- SQL Injection testing
- XSS protection testing
- Input sanitization
- Validation bypass attempts

#### Network Security
- CORS configuration
- Security headers (helmet)
- Rate limiting
- HTTPS enforcement (если применимо)

### 10.3 Data Integrity Testing

#### Database Operations
- CRUD operations корректность
- Transactions и rollbacks
- Cascade deletes
- Foreign key constraints
- Unique constraints (email)
- Data type validation

#### Concurrency Testing
- Race conditions
- Concurrent updates на один ресурс
- Deadlocks
- Connection pool exhaustion

---

## 11. Риски и митигация

### 11.1 Риски тестирования

| Риск | Вероятность | Влияние | Митигация |
|------|-------------|---------|-----------|
| Нет автоматических тестов | Высокая | Высокое | Написать automated tests для критических flows |
| Недостаточное test coverage | Средняя | Высокое | Приоритизация P0/P1 тест-кейсов |
| Нестабильное test окружение | Средняя | Среднее | Docker setup для консистентности |
| Отсутствие test data management | Высокая | Среднее | Seeders и cleanup scripts |
| Limited QA resources | Средняя | Среднее | Автоматизация критических tests |

### 11.2 Проектные риски

| Риск | Вероятность | Влияние | Митигация |
|------|-------------|---------|-----------|
| PostgreSQL connection failures | Средняя | Критическое | Health checks, retry logic |
| JWT secret leaked | Низкая | Критическое | Secret rotation policy, env security |
| Email service unavailable | Средняя | Среднее | Queue system, graceful degradation |
| Rate limiting not sufficient | Средняя | Высокое | Monitoring, adjust limits |
| Cascade delete data loss | Низкая | Высокое | Pre-delete validation, soft deletes |

---

## 12. Входные и выходные критерии

### 12.1 Entry Criteria (Начало тестирования)

**Обязательные**:
- ✅ Код завершен и code reviewed
- ✅ Приложение деплоится без ошибок
- ✅ Database migrations выполнены
- ✅ Test environment готов
- ✅ Swagger documentation обновлена
- ✅ .env.example актуален

**Желательные**:
- ✅ Unit tests написаны и проходят
- ✅ Linting errors исправлены
- ✅ Все TODO комментарии обработаны

### 12.2 Exit Criteria (Завершение тестирования)

**Обязательные для release**:
- ✅ Все P0 тест-кейсы passed (100%)
- ✅ Минимум 95% P1 тест-кейсов passed
- ✅ 0 open critical bugs
- ✅ 0 open high severity bugs (или approved to defer)
- ✅ Security testing passed (0 critical/high vulnerabilities)
- ✅ Performance requirements met
- ✅ Regression testing completed

**Желательные**:
- ✅ 90%+ P2 тест-кейсов passed
- ✅ 80%+ P3 тест-кейсов passed
- ✅ Code coverage > 80%
- ✅ All medium bugs fixed или documented

---

## 13. Процесс тестирования

### 13.1 Workflow

```
1. Получение build
   ↓
2. Smoke testing (30 мин)
   ↓
3. Functional testing (2-3 дня)
   ↓
4. Integration testing (1 день)
   ↓
5. Security testing (1-2 дня)
   ↓
6. Performance testing (1 день)
   ↓
7. Regression testing (1 день)
   ↓
8. Sign-off
```

### 13.2 Bug Reporting Process

**Severity Levels**:

**Critical (S1)**:
- Приложение не запускается
- Полная потеря функциональности
- Security breach
- Data loss

**High (S2)**:
- Major функция не работает
- Workaround отсутствует
- Authentication failure
- Authorization bypass

**Medium (S3)**:
- Minor функция не работает
- Workaround существует
- UI/UX issues
- Performance degradation

**Low (S4)**:
- Косметические issues
- Typos
- Minor UI inconsistencies

**Bug Report Template**:
```markdown
## [BUG-XXX] Заголовок бага

**Severity**: Critical/High/Medium/Low
**Priority**: P0/P1/P2/P3
**Module**: Authentication/Users/Roles/etc
**Environment**: Dev/Staging/Production

### Description
Краткое описание проблемы

### Steps to Reproduce
1. Step 1
2. Step 2
3. Step 3

### Expected Result
Что должно произойти

### Actual Result
Что происходит на самом деле

### Screenshots/Logs
Приложить скриншоты, логи, curl команды

### Additional Info
- Browser/Client: Postman 10.x
- Node version: 14.x
- Database version: PostgreSQL 13
```

### 13.3 Test Execution Process

**Ежедневно**:
1. Pull latest code
2. Run database migrations
3. Execute smoke tests
4. Execute новые/измененные test cases
5. Report bugs
6. Update test documentation

**Перед релизом**:
1. Full regression suite
2. Security scan
3. Performance testing
4. Staging deployment verification
5. Sign-off meeting
6. Test summary report

---

## 14. Инструменты тестирования

### 14.1 API Testing Tools

**Postman**:
- Создание коллекций тест-кейсов
- Environment variables (dev, staging, prod)
- Pre-request scripts для auth
- Test scripts для assertions
- Newman для CI/CD

**Альтернативы**:
- Insomnia
- REST Client (VS Code)
- HTTPie (CLI)
- cURL (CLI)

### 14.2 Automation Framework (Рекомендуется)

**Jest + Supertest**:
```javascript
// Пример автоматического теста
describe('Auth API', () => {
  test('POST /auth/register - success', async () => {
    const response = await request(app)
      .post('/v1/auth/register')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'Password123',
        roleId: 2
      })
      .expect(201);
    
    expect(response.body).toHaveProperty('user');
    expect(response.body).toHaveProperty('tokens');
    expect(response.body.user).not.toHaveProperty('password');
  });
});
```

### 14.3 Security Testing Tools

- **OWASP ZAP**: Automated security scanning
- **Burp Suite**: Manual security testing
- **SQLMap**: SQL Injection testing
- **npm audit**: Dependency vulnerabilities

### 14.4 Performance Testing Tools

- **Apache JMeter**: GUI-based load testing
- **k6**: Script-based modern load testing
- **Artillery**: YAML-based load testing
- **Clinic.js**: Node.js performance profiling

### 14.5 Database Tools

- **pgAdmin 4**: PostgreSQL GUI
- **DBeaver**: Universal database tool
- **psql**: PostgreSQL CLI

---

## 15. Deliverables (Результаты тестирования)

### 15.1 Документы

1. **Test Plan** (этот документ)
2. **Test Cases** (03_Test_Cases.md)
3. **Test Scenarios** (04_Test_Scenarios.md)
4. **Test Execution Report**
5. **Bug Reports**
6. **Test Summary Report**
7. **Sign-off Document**

### 15.2 Test Execution Report (Шаблон)

```markdown
# Test Execution Report

**Date**: DD/MM/YYYY
**Build**: v1.0.0
**Environment**: Staging
**Tester**: [Name]

## Summary
- Total test cases: 50
- Executed: 50 (100%)
- Passed: 45 (90%)
- Failed: 3 (6%)
- Blocked: 2 (4%)

## Module-wise Results
| Module | Total | Passed | Failed | Pass Rate |
|--------|-------|--------|--------|-----------|
| Authentication | 11 | 10 | 1 | 91% |
| Users | 11 | 11 | 0 | 100% |
| Roles | 4 | 3 | 1 | 75% |
| Security | 4 | 3 | 1 | 75% |
| API General | 5 | 5 | 0 | 100% |

## Failed Test Cases
- TC-AUTH-008: Rate limiting не работает в dev mode (Expected)
- TC-ROLE-004: Cascade delete ведет себя неожиданно
- TC-SEC-002: XSS sanitization частично не работает

## Blocked Test Cases
- TC-AUTH-009: SMTP не настроен в test environment
- TC-AUTH-010: Зависит от TC-AUTH-009

## Defects Summary
- Critical: 0
- High: 2 (BUG-001, BUG-002)
- Medium: 1 (BUG-003)
- Low: 0

## Recommendations
- Исправить cascade delete логику
- Настроить SMTP для тестирования
- Добавить XSS tests для всех text полей
```

---

## 16. Dependencies и Prerequisites

### 16.1 Для запуска тестов нужно:

**Software**:
- Node.js >= 12.0.0
- PostgreSQL >= 10
- Yarn или npm
- Git

**Configuration**:
- .env файл настроен
- Database создана
- Migrations выполнены
- Seeders загружены (опционально)

**Network**:
- Доступ к PostgreSQL (порт 5432)
- Доступ к SMTP серверу (для email tests)
- Интернет (для npm packages)

---

## 17. Коммуникация

### 17.1 Отчетность

**Daily**:
- Standup: статус тестирования
- Slack/Email: critical bugs

**Weekly**:
- Test execution summary
- Metrics dashboard update
- Risk assessment

**Per Release**:
- Test summary report
- Sign-off document
- Known issues document

### 17.2 Escalation Path

**Level 1**: QA Engineer → QA Lead  
**Level 2**: QA Lead → Engineering Manager  
**Level 3**: Engineering Manager → CTO

**Escalation triggers**:
- Critical bug найден
- Testing blocked
- Timeline at risk
- Environment issues

---

## 18. Contingency Plan

### 18.1 Если тестирование blocked

**Причина: Database недоступна**
- План: Переключиться на другое окружение
- План Б: Postpone DB-dependent tests, focus на validation tests

**Причина: Критический bug найден**
- План: Stop further testing, escalate immediately
- План Б: Continue testing unaffected areas

**Причина: Недостаточно времени**
- План: Фокус на P0 тест-кейсах только
- План Б: Request extension или reduce scope

---

## 19. Acceptance Criteria

### 19.1 Для Sign-off

Тестирование считается завершенным когда:

1. ✅ Все P0 тест-кейсы passed
2. ✅ Минимум 95% P1 тест-кейсов passed
3. ✅ 0 open critical bugs
4. ✅ All high bugs fixed или approved to defer
5. ✅ Security testing completed с 0 critical findings
6. ✅ Performance testing passed (response time < 500ms)
7. ✅ Regression testing completed
8. ✅ Staging smoke tests passed
9. ✅ Test report submitted
10. ✅ Sign-off от QA Lead получен

---

## 20. Continuous Improvement

### 20.1 После каждого цикла тестирования

**Retrospective вопросы**:
- Что прошло хорошо?
- Что можно улучшить?
- Какие новые риски выявлены?
- Какие инструменты нужны?
- Какие процессы нужно изменить?

**Action items**:
- Update test cases
- Automate manual tests
- Improve test data management
- Enhance tooling

### 20.2 Test Automation Roadmap

**Phase 1** (Priority: High):
- Smoke tests automation
- Critical authentication flows
- Basic CRUD operations

**Phase 2** (Priority: Medium):
- All positive test cases
- Major negative test cases
- Integration tests

**Phase 3** (Priority: Low):
- Edge cases
- Performance tests automation
- Security tests automation

---

## Appendix

### A. Glossary

- **API**: Application Programming Interface
- **CRUD**: Create, Read, Update, Delete
- **JWT**: JSON Web Token
- **ORM**: Object-Relational Mapping
- **RBAC**: Role-Based Access Control
- **SMTP**: Simple Mail Transfer Protocol
- **XSS**: Cross-Site Scripting

### B. References

- [Swagger Documentation](http://localhost:3000/v1/docs)
- [Sequelize Documentation](https://sequelize.org/)
- [Express.js Documentation](https://expressjs.com/)
- [Jest Documentation](https://jestjs.io/)

---

**Версия документа**: 1.0  
**Дата последнего обновления**: 31 марта 2026  
**Следующий review**: Перед следующим релизом
