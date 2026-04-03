# Техники тест-дизайна

## Введение

Данный документ описывает техники тест-дизайна, применяемые для проектирования тестов Node API PostgreSQL. Использование различных техник помогает обеспечить максимальное покрытие функциональности при оптимальном количестве тест-кейсов.

---

## 1. Equivalence Partitioning (Разбиение на классы эквивалентности)

### Определение
Разделение входных данных на группы (классы), которые должны обрабатываться системой одинаково. Из каждого класса выбирается один представитель для тестирования.

### Применение к проекту

#### Пример 1: Регистрация пользователя - поле email

**Валидные классы эквивалентности**:
- Корректный email формат: `user@example.com`
- Email с цифрами: `user123@test.com`
- Email с точками: `first.last@domain.co.uk`
- Email с дефисами: `user-name@test-domain.com`

**Тест-данные (один представитель)**:
- ✅ `user@example.com`

**Невалидные классы эквивалентности**:
- Без @ символа: `userexample.com`
- Без домена: `user@`
- Без локальной части: `@example.com`
- Пустая строка: `""`
- Null значение: `null`
- Специальные символы: `user#$%@example.com`
- Пробелы: `user @example.com`

**Тест-данные (представители)**:
- ❌ `invalid-email` (без @)
- ❌ `user@` (без домена)
- ❌ `@example.com` (без локальной части)
- ❌ `""` (пустая строка)
- ❌ `null`

**Покрытые тест-кейсы**: TC-AUTH-003

---

#### Пример 2: Регистрация пользователя - поле password

**Валидные классы**:
- 8+ символов, буквы + цифры: `Password123`
- Длинный пароль с буквами и цифрами: `VeryLongPassword123456789`
- С специальными символами: `Pass@123!`

**Тест-данные**:
- ✅ `Password123`

**Невалидные классы**:
- < 8 символов: `Pass1`
- Только буквы: `Password`
- Только цифры: `12345678`
- Пустая строка: `""`
- Только пробелы: `"        "`

**Тест-данные**:
- ❌ `Pass1` (< 8 символов)
- ❌ `Password` (нет цифр)
- ❌ `12345678` (нет букв)

**Покрытые тест-кейсы**: TC-AUTH-004

---

#### Пример 3: Поле roleId

**Валидные классы**:
- Существующий roleId: `1` (ADMIN)
- Существующий roleId: `2` (USER)

**Тест-данные**:
- ✅ `2` (USER role)

**Невалидные классы**:
- Несуществующий roleId: `999`
- Отрицательный: `-1`
- Ноль: `0`
- Строка: `"admin"`
- Null: `null`
- Float: `1.5`

**Тест-данные**:
- ❌ `999` (не существует)
- ❌ `"string"` (неверный тип)

**Покрытые тест-кейсы**: TC-VAL-003

---

## 2. Boundary Value Analysis (Анализ граничных значений)

### Определение
Тестирование граничных значений входных данных, так как ошибки часто встречаются на границах диапазонов.

### Применение к проекту

#### Пример 1: Длина пароля

**Границы**: минимум 8 символов

| Значение | Длина | Ожидаемый результат | Категория |
|----------|-------|---------------------|-----------|
| `Pass12` | 7 | ❌ Invalid | Чуть ниже границы |
| `Pass123` | 8 | ✅ Valid | На границе (min) |
| `Pass1234` | 9 | ✅ Valid | Чуть выше границы |
| `P1` | 2 | ❌ Invalid | Намного ниже |
| [1000 символов] | 1000 | ✅ Valid | Очень большое значение |

**Тест-данные для BVA**:
- `Pass12` (7 chars) - невалидно
- `Pass123` (8 chars) - валидно
- `Pass1234` (9 chars) - валидно

**Покрытые тест-кейсы**: TC-AUTH-004

---

#### Пример 2: Пагинация - параметр page

**Границы**: минимум 1

| Значение | Ожидаемый результат | Категория |
|----------|---------------------|-----------|
| `0` | ❌ Invalid (< min) | Ниже границы |
| `1` | ✅ Valid | На границе (min) |
| `2` | ✅ Valid | Выше границы |
| `-1` | ❌ Invalid | Отрицательное |
| `999999` | ✅ Valid (пустой результат) | Очень большое |

**Тест-данные**:
- `page=0` - должен вернуть validation error
- `page=1` - первая страница
- `page=999999` - пустой массив или последняя страница

**Покрытые тест-кейсы**: TC-USER-009

---

#### Пример 3: Пагинация - параметр limit

**Границы**: минимум 1, максимум (если установлен)

| Значение | Ожидаемый результат | Категория |
|----------|---------------------|-----------|
| `0` | ❌ Invalid | Ниже границы |
| `1` | ✅ Valid | На границе (min) |
| `10` | ✅ Valid | Default value |
| `100` | ✅ Valid | Большое значение |
| `1000` | ⚠️ Performance issue | Очень большое |

**Тест-данные**:
- `limit=0` - validation error
- `limit=1` - вернуть 1 запись
- `limit=1000` - проверить performance

---

#### Пример 4: UserId в URL параметрах

**Границы**: целые положительные числа (AUTO_INCREMENT)

| Значение | Ожидаемый результат | Категория |
|----------|---------------------|-----------|
| `0` | ❌ Not Found | Ниже min |
| `1` | ✅ Valid (если существует) | Min |
| `999` | ❌ Not Found (обычно) | Несуществующий |
| `-1` | ❌ Invalid или Not Found | Отрицательный |
| `2147483647` | ❌ Not Found | MAX_INT |
| `abc` | ❌ Validation error | Не число |

**Тест-данные**:
- `userId=1` - существующий
- `userId=99999` - несуществующий
- `userId=-1` - невалидный

**Покрытые тест-кейсы**: TC-USER-008, TC-VAL-003

---

## 3. Decision Table Testing (Тестирование таблиц решений)

### Определение
Техника для тестирования комбинаций условий и их результатов. Используется когда поведение системы зависит от нескольких условий.

### Применение к проекту

#### Пример 1: Доступ к USER endpoints

**Условия**:
1. Пользователь авторизован? (Да/Нет)
2. Роль пользователя? (ADMIN/USER/None)
3. Запрашивает свои данные? (Да/Нет/N/A)

**Таблица решений**:

| Test# | Авторизован | Роль | Свои данные | Action | Ожид. результат |
|-------|-------------|------|-------------|--------|----------------|
| 1 | Да | ADMIN | N/A | GET /users | ✅ 200 |
| 2 | Да | ADMIN | Нет | GET /users/10 | ✅ 200 |
| 3 | Да | USER | N/A | GET /users | ❌ 403 |
| 4 | Да | USER | Да | GET /users/5 (own) | ✅ 200 |
| 5 | Да | USER | Нет | GET /users/10 (other) | ❌ 403 |
| 6 | Нет | None | N/A | GET /users | ❌ 401 |
| 7 | Нет | None | N/A | GET /users/5 | ❌ 401 |

**Покрытые тест-кейсы**: TC-USER-001, TC-USER-002, TC-USER-003, TC-USER-004, TC-JWT-001

---

#### Пример 2: Обновление пользователя

**Условия**:
1. Авторизован? (Да/Нет)
2. Роль? (ADMIN/USER)
3. Обновляет свои данные? (Да/Нет)
4. Email уникален? (Да/Нет)

**Таблица решений**:

| Test# | Авторизован | Роль | Свои данные | Email уникален | Результат |
|-------|-------------|------|-------------|----------------|-----------|
| 1 | Да | ADMIN | Нет | Да | ✅ 200 |
| 2 | Да | ADMIN | Нет | Нет | ❌ 400 |
| 3 | Да | USER | Да | Да | ✅ 200 |
| 4 | Да | USER | Да | Нет | ❌ 400 |
| 5 | Да | USER | Нет | - | ❌ 403 |
| 6 | Нет | - | - | - | ❌ 401 |

**Покрытые тест-кейсы**: TC-USER-005, TC-USER-006

---

#### Пример 3: Rate Limiting Logic

**Условия**:
1. Environment? (development/production)
2. Endpoint? (auth/other)
3. Количество запросов? (< 20 / >= 20)
4. Успешные запросы? (Да/Нет)

**Таблица решений**:

| Test# | Environment | Endpoint | Запросов | Успешные | Rate Limited? |
|-------|-------------|----------|----------|----------|---------------|
| 1 | production | auth | < 20 | Нет | ❌ No |
| 2 | production | auth | >= 20 | Нет | ✅ Yes |
| 3 | production | auth | >= 20 | Да | ❌ No (skip successful) |
| 4 | production | other | >= 20 | Нет | ❌ No (not auth endpoint) |
| 5 | development | auth | >= 20 | Нет | ❌ No (dev mode) |

**Покрытые тест-кейсы**: TC-AUTH-008

---

## 4. State Transition Testing (Тестирование переходов состояний)

### Определение
Тестирование переходов объекта между различными состояниями. Применяется когда система имеет состояния и события, вызывающие переходы.

### Применение к проекту

#### Пример 1: Жизненный цикл пользователя

**Диаграмма состояний**:

```
[Незарегистрированный]
         |
         | (register)
         ↓
[Зарегистрированный, не авторизован]
         |
         | (login)
         ↓
    [Авторизованный]
         |
         ├─(update)──→ [Авторизованный с обновленными данными]
         |                    |
         |                    ├─(logout)──→ [Не авторизован]
         |                    |
         |                    └─(token expires)──→ [Не авторизован]
         |
         └─(delete)──→ [Удаленный]
```

**Валидные переходы**:

| Текущее состояние | Событие | Новое состояние | Тест |
|-------------------|---------|-----------------|------|
| Незарегистрированный | register | Зарегистрированный | TC-AUTH-001 |
| Зарегистрированный | login | Авторизованный | TC-AUTH-005 |
| Авторизованный | update | Авторизованный (updated) | TC-USER-005 |
| Авторизованный | token expires | Не авторизован | TC-JWT-003 |
| Авторизованный (ADMIN) | delete self | Удаленный | TC-USER-007 |

**Невалидные переходы**:

| Текущее состояние | Событие | Ожидаемый результат | Тест |
|-------------------|---------|---------------------|------|
| Незарегистрированный | login | 401 Unauthorized | TC-AUTH-007 |
| Не авторизован | get user data | 401 Unauthorized | TC-JWT-001 |
| Авторизованный (USER) | delete other user | 403 Forbidden | TC-USER-002 |
| Удаленный | login | 401 (user not found) | New test |

**Покрытые тест-кейсы**: Сценарий 1 (E2E-SCENARIO-001)

---

#### Пример 2: Жизненный цикл JWT токена

**Диаграмма состояний**:

```
[Не существует]
      |
      | (login/register)
      ↓
[Active Token]
      |
      ├─(used for auth)──→ [Active Token] (циклично)
      |
      ├─(30 min passed)──→ [Expired Token]
      |
      └─(user deleted)──→ [Invalid Token]

[Expired Token]
      |
      └─(refresh)──→ [New Active Token]
```

**Тесты переходов**:
- Создание токена: TC-AUTH-001, TC-AUTH-005
- Использование активного: TC-USER-001, TC-USER-003
- Истечение: TC-JWT-003
- Refresh: TC-JWT-004

---

#### Пример 3: Состояние роли

```
[Не существует]
      |
      | (create)
      ↓
[Существует, нет пользователей]
      |
      ├─(assign to user)──→ [Существует с пользователями]
      |                            |
      |                            ├─(update)──→ [Обновленная роль]
      |                            |
      |                            └─(delete)──→ [Удалена + CASCADE?]
      |
      └─(delete)──→ [Удалена]
```

**Покрытые тест-кейсы**: TC-ROLE-001, TC-ROLE-004

---

## 5. Boundary Value Analysis (Анализ граничных значений)

### Определение
Фокус на значениях на границах допустимых диапазонов, так как ошибки часто возникают именно там.

### Применение к проекту

#### Пример 1: Password length

**Минимальная граница**: 8 символов

**Тестовые значения**:
- `Pass12` (7 chars) → ❌ MIN-1
- `Pass123` (8 chars) → ✅ MIN
- `Pass1234` (9 chars) → ✅ MIN+1
- `P1` (2 chars) → ❌ Намного ниже
- [String из 1000 символов] → ✅ Проверка upper bound

**Покрытые тест-кейсы**: TC-AUTH-004

---

#### Пример 2: Пагинация - page parameter

**Минимальная граница**: 1

| Значение | Валидность | Описание |
|----------|------------|----------|
| -1 | ❌ | Ниже минимума |
| 0 | ❌ | Граница-1 |
| 1 | ✅ | Минимум (граница) |
| 2 | ✅ | Граница+1 |
| 1000 | ✅ | Большое значение |
| 2147483647 | ✅ | MAX_INT |

---

#### Пример 3: Пагинация - limit parameter

**Границы**: минимум 1, default 10

| Значение | Валидность | Описание |
|----------|------------|----------|
| 0 | ❌ | Ниже минимума |
| 1 | ✅ | Минимум |
| 2 | ✅ | Минимум+1 |
| 10 | ✅ | Default |
| 99 | ✅ | Большое |
| 100 | ✅ | Очень большое |
| 1000 | ⚠️ | Performance test |

**Покрытые тест-кейсы**: TC-USER-009

---

#### Пример 4: Rate Limiting

**Граница**: 20 запросов за 15 минут (в production)

| Количество запросов | Ожидаемый результат |
|---------------------|---------------------|
| 19 | ✅ 401 (authentication failed) |
| 20 | ✅ 401 (последний allowed) |
| 21 | ❌ 429 (rate limited) |
| 22 | ❌ 429 (rate limited) |

**Временные границы**:
- 14:59 после первого запроса → Rate limit еще активен
- 15:01 после первого запроса → Rate limit сброшен

**Покрытые тест-кейсы**: TC-AUTH-008

---

#### Пример 5: JWT Token Expiration

**Границы**: 30 минут для access token

| Время после выдачи | Статус токена | Результат запроса |
|--------------------|---------------|-------------------|
| 29:00 | ✅ Valid | 200 OK |
| 29:59 | ✅ Valid | 200 OK |
| 30:00 | ⚠️ Граница | 200 или 401 |
| 30:01 | ❌ Expired | 401 Unauthorized |
| 31:00 | ❌ Expired | 401 Unauthorized |

**Покрытые тест-кейсы**: TC-JWT-003

---

## 6. Error Guessing (Предположение об ошибках)

### Определение
Использование опыта и интуиции тестировщика для предсказания возможных ошибок.

### Применение к проекту

#### Категория 1: Типичные ошибки программирования

**Предположения**:
- Null pointer exceptions → Тест: отправить null values
- Off-by-one errors → Тест: граничные значения для массивов
- Integer overflow → Тест: очень большие числа
- String concatenation → Тест: специальные символы в строках
- Case sensitivity → Тест: EMAIL@EXAMPLE.COM vs email@example.com

**Тест-кейсы**:
```bash
# Null values
POST /v1/auth/register
Body: {"name": null, "email": "test@test.com", ...}

# Case sensitivity email
POST /v1/auth/login
Body: {"email": "TEST@EXAMPLE.COM", "password": "Pass123"}
# Если зарегистрирован как test@example.com
```

---

#### Категория 2: Security-related guesses

**Предположения**:
- SQL Injection через любые text поля
- XSS через name, description поля
- JWT token manipulation (изменение payload)
- Session fixation (если сессии используются)
- IDOR (Insecure Direct Object Reference)
- Mass assignment vulnerabilities

**Тест-кейсы**:
```bash
# Mass assignment attempt
PATCH /v1/users/5
Body: {"name": "Test", "role_id": 1}  # Попытка изменить роль
# Ожидается: либо игнорирование role_id, либо 400 error
```

**Покрытые тест-кейсы**: TC-SEC-001, TC-SEC-002, TC-SEC-003

---

#### Категория 3: Integration issues

**Предположения**:
- Database connection pool exhaustion
- Email service timeout
- Slow database queries (N+1 problem)
- Memory leaks при long-running operations
- Race conditions при concurrent requests

**Тест-кейсы**:
- TC-DB-003: Connection pool test
- E2E-SCENARIO-005: Concurrent operations
- E2E-SCENARIO-006: Load testing (memory leaks)

---

#### Категория 4: Edge cases

**Предположения**:
- Очень длинные строки (1MB text)
- Специальные Unicode символы: 测试, مرحبا, 🔥
- Empty arrays/objects
- Trailing/leading whitespace: `" test@test.com "`
- Multiple spaces: `"John    Doe"`

**Тест-данные**:
```bash
# Unicode в name
POST /v1/auth/register
Body: {"name": "用户测试", "email": "chinese@test.com", ...}

# Whitespace в email
POST /v1/auth/login
Body: {"email": " test@test.com ", "password": "Pass123"}

# Emoji в name
POST /v1/auth/register
Body: {"name": "John 🔥 Doe", ...}
```

---

#### Категория 5: Time-related issues

**Предположения**:
- Timezone issues (timestamps)
- Daylight saving time transitions
- Token expiration timing (off-by-one seconds)
- Race conditions с timestamps

**Тест-кейсы**:
```bash
# Token ровно на границе expiration (30:00 минут)
# modified_date_time корректно обновляется
# created_date_time в правильном timezone
```

---

## 7. Pairwise Testing (Комбинаторное тестирование)

### Определение
Тестирование всех возможных пар значений параметров (вместо всех возможных комбинаций).

### Применение к проекту

#### Пример: Фильтрация и пагинация пользователей

**Параметры**:
1. `name` (null, "John")
2. `email` (null, "test@test.com")
3. `roleId` (null, 1, 2)
4. `page` (1, 2)
5. `limit` (5, 10)
6. `sortBy` (null, "name:asc", "name:desc")

**Все комбинации**: 2 × 2 × 3 × 2 × 2 × 3 = 144 тест-кейса

**Pairwise** (покрытие всех пар): ~20-30 тест-кейсов

**Примеры pairwise комбинаций**:

| Test# | name | email | roleId | page | limit | sortBy |
|-------|------|-------|--------|------|-------|--------|
| 1 | null | null | null | 1 | 10 | null |
| 2 | "John" | null | 1 | 1 | 5 | "name:asc" |
| 3 | null | "test@test.com" | 2 | 2 | 10 | "name:desc" |
| 4 | "John" | "test@test.com" | null | 1 | 10 | null |
| 5 | null | null | 1 | 2 | 5 | "name:asc" |
| ... | ... | ... | ... | ... | ... | ... |

**Инструменты для генерации**:
- PICT (Microsoft)
- AllPairs
- Или ручной отбор важных комбинаций

---

## 8. Use Case Testing (Тестирование вариантов использования)

### Определение
Тестирование на основе реальных пользовательских сценариев использования системы.

### Применение к проекту

#### Use Case 1: Новый пользователь регистрируется

**Actors**: Неавторизованный посетитель

**Preconditions**: Email не занят

**Main Flow**:
1. Пользователь заходит на сайт/приложение
2. Нажимает "Регистрация"
3. Заполняет форму (name, email, password)
4. Нажимает "Зарегистрироваться"
5. Система валидирует данные
6. Система создает пользователя
7. Система возвращает токены
8. Пользователь автоматически залогинен

**Alternative Flows**:
- 5a. Email уже существует → Показать ошибку, остаться на форме
- 5b. Пароль слабый → Показать требования к паролю
- 5c. Email невалиден → Показать ошибку формата

**Покрытие**: TC-AUTH-001, TC-AUTH-002, TC-AUTH-003, TC-AUTH-004

---

#### Use Case 2: Администратор создает пользователей для команды

**Actors**: ADMIN

**Preconditions**: Залогинен как ADMIN

**Main Flow**:
1. ADMIN открывает панель управления
2. Переходит в раздел "Users"
3. Нажимает "Create User"
4. Заполняет данные (name, email, password, role)
5. Система создает пользователя
6. ADMIN видит нового пользователя в списке
7. ADMIN отправляет credentials новому сотруднику

**Alternative Flows**:
- 5a. Email занят → Ошибка, вернуться к форме
- 5b. Роль не существует → Ошибка
- 7a. ADMIN забывает отправить credentials → Сотрудник использует "Forgot Password"

**Покрытие**: Сценарий 2 (E2E-SCENARIO-002)

---

#### Use Case 3: Пользователь забыл пароль

**Actors**: Зарегистрированный USER

**Preconditions**: Пользователь зарегистрирован, но забыл пароль

**Main Flow**:
1. Пользователь пытается войти, но не помнит пароль
2. Нажимает "Forgot Password"
3. Вводит email
4. Система отправляет email с reset link
5. Пользователь открывает email
6. Кликает на ссылку
7. Вводит новый пароль
8. Система обновляет пароль
9. Пользователь логинится с новым паролем

**Alternative Flows**:
- 4a. Email не существует → Система все равно возвращает success (security)
- 6a. Ссылка истекла (> 10 минут) → Показать ошибку, предложить повторить
- 7a. Новый пароль слабый → Показать требования

**Покрытие**: Сценарий 3 (E2E-SCENARIO-003)

---

## 9. Exploratory Testing Charter Template

### Определение
Структурированное исследовательское тестирование с определенной целью и time-box.

### Шаблон Charter

```markdown
**Explore**: [Область системы]
**With**: [Инструменты/данные/подход]
**To discover**: [Тип проблем]
**Time**: [60-120 минут]
```

### Примеры для проекта

#### Charter 1: Authentication Security

```markdown
**Explore**: Authentication endpoints (login, register, forgot-password)
**With**: Burp Suite, различные payload для injection
**To discover**: Security vulnerabilities, bypass техники
**Time**: 90 минут

**Areas to investigate**:
- SQL Injection vectors
- XSS payloads
- Rate limiting bypass
- Token manipulation
- Timing attacks
- Brute force possibilities

**Notes/Findings**: [Заполняется во время session]
```

---

#### Charter 2: API Edge Cases

```markdown
**Explore**: All API endpoints
**With**: Postman, invalid/unexpected inputs
**To discover**: Unhandled edge cases, error handling issues
**Time**: 60 минут

**Areas to investigate**:
- Очень длинные строки
- Специальные символы
- Unicode characters
- Empty values
- Null values
- Negative numbers
- Very large numbers

**Notes/Findings**: [Заполняется во время session]
```

---

#### Charter 3: Performance под различными условиями

```markdown
**Explore**: System performance
**With**: JMeter, различные load patterns
**To discover**: Performance bottlenecks, degradation points
**Time**: 120 минут

**Test scenarios**:
- Gradual load increase (найти breaking point)
- Spike load (резкий скачок)
- Sustained load (memory leaks?)
- Mixed operations (CRUD mix)

**Notes/Findings**: [Заполняется во время session]
```

---

## 10. Cause-Effect Graphing (Граф причин-следствий)

### Определение
Графическое представление логических связей между входными условиями (причинами) и выходными действиями (следствиями).

### Применение к проекту

#### Пример: Update User Endpoint

**Причины (Inputs/Conditions)**:
- C1: Пользователь авторизован
- C2: Пользователь - ADMIN
- C3: Пользователь - USER
- C4: userId в URL = userId в токене (свои данные)
- C5: Email в body уникален
- C6: Password валиден (если передан)

**Следствия (Effects/Actions)**:
- E1: Обновление успешно (200)
- E2: Unauthorized (401)
- E3: Forbidden (403)
- E4: Bad Request (400)
- E5: Not Found (404)

**Правила (Logic)**:
- R1: ¬C1 → E2 (не авторизован → 401)
- R2: C1 ∧ C2 → E1 (авторизован И admin → 200)
- R3: C1 ∧ C3 ∧ C4 → E1 (авторизован И user И свои данные → 200)
- R4: C1 ∧ C3 ∧ ¬C4 → E3 (авторизован И user И чужие данные → 403)
- R5: C1 ∧ ¬C5 → E4 (авторизован И email не уникален → 400)
- R6: C1 ∧ ¬C6 → E4 (авторизован И password невалиден → 400)

**Truth Table** (упрощенная):

| C1 | C2 | C3 | C4 | C5 | C6 | Result |
|----|----|----|----|----|----|----|
| 0 | - | - | - | - | - | E2 (401) |
| 1 | 1 | 0 | - | 1 | 1 | E1 (200) |
| 1 | 0 | 1 | 1 | 1 | 1 | E1 (200) |
| 1 | 0 | 1 | 0 | - | - | E3 (403) |
| 1 | - | - | - | 0 | - | E4 (400) |
| 1 | - | - | - | - | 0 | E4 (400) |

**Покрытые тест-кейсы**: TC-USER-005, TC-USER-006

---

## 11. Classification Tree Method

### Определение
Иерархическое разбиение входных данных на классы и комбинации для систематического тестирования.

### Применение к проекту

#### Пример: Register Endpoint Classification

```
Register Endpoint
├── Email
│   ├── Valid Format
│   │   ├── Standard: user@example.com
│   │   ├── With dots: first.last@example.com
│   │   └── With numbers: user123@example.com
│   └── Invalid Format
│       ├── No @: userexample.com
│       ├── No domain: user@
│       └── Empty: ""
├── Password
│   ├── Valid
│   │   ├── Minimum (8 chars): Pass123
│   │   ├── Long: VeryLongPassword123
│   │   └── With special: Pass@123!
│   └── Invalid
│       ├── Too short: Pass1
│       ├── No numbers: Password
│       └── No letters: 12345678
├── RoleId
│   ├── Valid
│   │   ├── Admin: 1
│   │   └── User: 2
│   └── Invalid
│       ├── Non-existent: 999
│       ├── String: "admin"
│       └── Null: null
└── Name
    ├── Valid
    │   ├── Simple: "John Doe"
    │   ├── With numbers: "User123"
    │   └── Unicode: "用户"
    └── Invalid
        ├── Empty: ""
        ├── Only spaces: "   "
        └── Too long: [1000 chars]
```

**Комбинации для тестирования**:
- Valid Email + Valid Password + Valid RoleId + Valid Name → 201
- Invalid Email + Valid Password + Valid RoleId + Valid Name → 400
- Valid Email + Invalid Password + Valid RoleId + Valid Name → 400
- ... и т.д.

---

## 12. All-Pairs (Pairwise) Testing

### Применение

Уже описано в разделе 7 (Pairwise Testing) выше.

---

## 13. Risk-Based Testing

### Определение
Приоритизация тестирования на основе рисков (вероятность × влияние).

### Риск-матрица для проекта

| Функциональность | Вероятность сбоя | Влияние | Риск | Приоритет тестирования |
|------------------|------------------|---------|------|------------------------|
| JWT Authentication | Средняя | Критическое | ВЫСОКИЙ | P0 |
| SQL Injection защита | Низкая | Критическое | ВЫСОКИЙ | P0 |
| RBAC | Средняя | Высокое | ВЫСОКИЙ | P0 |
| Password hashing | Низкая | Критическое | СРЕДНИЙ | P1 |
| Rate Limiting | Средняя | Среднее | СРЕДНИЙ | P1 |
| Email service | Высокая | Низкое | СРЕДНИЙ | P1 |
| Pagination | Низкая | Низкое | НИЗКИЙ | P2 |
| Sorting | Низкая | Низкое | НИЗКИЙ | P3 |

**Стратегия**:
1. Начать с HIGH риска (P0)
2. Затем СРЕДНИЙ риск (P1)
3. Низкий риск (P2-P3) по возможности

---

## 14. Positive vs Negative Testing Balance

### Рекомендуемый баланс

**Для критических функций** (Authentication, Authorization):
- Positive tests: 30%
- Negative tests: 70%

**Для обычных CRUD функций**:
- Positive tests: 50%
- Negative tests: 50%

**Для вспомогательных функций** (Pagination, Sorting):
- Positive tests: 70%
- Negative tests: 30%

### Текущее покрытие

| Модуль | Positive | Negative | Соотношение |
|--------|----------|----------|-------------|
| Authentication | 4 | 7 | 36% / 64% ✅ |
| Users | 6 | 5 | 55% / 45% ✅ |
| Security | 0 | 4 | 0% / 100% ✅ |
| JWT | 1 | 3 | 25% / 75% ✅ |

---

## 15. Практические рекомендации

### Когда использовать каждую технику

**Equivalence Partitioning**:
- ✅ Для validation тестирования
- ✅ Когда много похожих входных значений
- ✅ Для уменьшения количества тест-кейсов

**Boundary Value Analysis**:
- ✅ Для числовых полей (age, id, limit, page)
- ✅ Для строк с ограничениями длины
- ✅ Для временных ограничений (token expiration)

**Decision Table**:
- ✅ Для сложной бизнес-логики
- ✅ Для authorization rules
- ✅ Когда много условий влияют на результат

**State Transition**:
- ✅ Для объектов с жизненным циклом (User, Token)
- ✅ Для workflow тестирования
- ✅ Для проверки всех возможных переходов

**Error Guessing**:
- ✅ Дополнение к систематическим техникам
- ✅ Для Security testing
- ✅ Для Edge cases

**Use Case Testing**:
- ✅ Для E2E сценариев
- ✅ Для проверки реальных user flows
- ✅ Для acceptance testing

**Risk-Based Testing**:
- ✅ Для приоритизации
- ✅ При ограниченных ресурсах
- ✅ Для критических систем

---

## 16. Комбинирование техник

### Рекомендуемый подход

**Шаг 1**: Используйте **Use Case Testing** для определения основных сценариев  
**Шаг 2**: Примените **State Transition** для понимания жизненного цикла  
**Шаг 3**: Используйте **Decision Table** для сложных условий (authorization)  
**Шаг 4**: Примените **Equivalence Partitioning** для validation тестов  
**Шаг 5**: Добавьте **Boundary Value Analysis** для граничных случаев  
**Шаг 6**: Используйте **Error Guessing** для security и edge cases  
**Шаг 7**: Примените **Risk-Based** для приоритизации

### Пример комбинации для Authentication модуля

1. **Use Case**: "Пользователь логинится"
2. **Equivalence Partitioning**: email (valid/invalid), password (valid/invalid)
3. **Boundary Value**: password length (7, 8, 9 chars)
4. **Decision Table**: авторизован + роль → результат
5. **Error Guessing**: SQL injection в email, XSS в name
6. **Risk-Based**: Authentication - высокий риск → P0 приоритет

**Результат**: TC-AUTH-001 до TC-AUTH-011 (11 тест-кейсов)

---

## 17. Test Data Design

### Стратегия тестовых данных

#### 17.1 Имена и соглашения

**Users**:
- `admin@test.com` - ADMIN аккаунт
- `user1@test.com`, `user2@test.com` - обычные users
- `testuser@example.com` - для функциональных тестов
- `security@test.com` - для security тестов
- `concurrent@test.com` - для concurrency тестов

**Passwords**:
- `Admin123` - для admin
- `User123` - для обычных users
- `Password123` - для регистрации тестов
- `NewPassword456` - для reset password тестов

#### 17.2 Data Independence

**Принцип**: Каждый тест должен быть независимым

**Подходы**:
1. **Setup/Teardown**: создать данные перед тестом, удалить после
2. **Unique IDs**: использовать timestamp в email: `test_1711891200@test.com`
3. **Isolation**: каждый тест работает со своими данными

#### 17.3 Test Data Management

**Статические данные** (seeders):
- 2 роли (admin, user)
- 1 admin аккаунт
- 2-3 user аккаунта

**Динамические данные** (создаются в тестах):
- Пользователи для specific test cases
- Роли для testing
- Удаляются после теста

---

## 18. Traceability Matrix (Матрица трассируемости)

### Mapping: Требования → Техники → Тест-кейсы

| Требование | Техника | Тест-кейсы |
|------------|---------|------------|
| FR-1.1 Register | EP, BVA, Error Guessing | TC-AUTH-001 до TC-AUTH-004 |
| FR-1.2 Login | EP, Decision Table | TC-AUTH-005 до TC-AUTH-008 |
| NFR-1.1 JWT Auth | State Transition, BVA | TC-JWT-001 до TC-JWT-004 |
| NFR-1.4 Security | Error Guessing, Risk-Based | TC-SEC-001 до TC-SEC-004 |
| NFR-1.5 RBAC | Decision Table | TC-USER-002, TC-USER-004, TC-ROLE-002 |

---

## Заключение

Использование комбинации различных техник тест-дизайна позволяет:

1. **Максимизировать покрытие** с минимальным количеством тестов
2. **Систематически** подходить к тестированию
3. **Выявлять** сложные баги и edge cases
4. **Приоритизировать** тестирование по рискам
5. **Обосновывать** выбор тест-кейсов

**Рекомендация**: Комбинируйте несколько техник для каждого модуля, начиная с риск-ориентированного подхода для приоритизации.

---

**Версия документа**: 1.0  
**Последнее обновление**: 31 марта 2026  
**Автор**: QA Team
