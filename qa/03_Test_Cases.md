# Тест-кейсы

## Содержание

- [Модуль: Аутентификация](#модуль-аутентификация)
- [Модуль: Управление пользователями](#модуль-управление-пользователями)
- [Модуль: JWT Tokens](#модуль-jwt-tokens)
- [Модуль: Безопасность](#модуль-безопасность)
- [Модуль: Роли и права доступа](#модуль-роли-и-права-доступа)
- [Модуль: Валидация](#модуль-валидация)
- [Модуль: База данных](#модуль-база-данных)
- [Модуль: API общие](#модуль-api-общие)
- [Модуль: Error Handling](#модуль-error-handling)
- [Модуль: Swagger Documentation](#модуль-swagger-documentation)

---

## Модуль: Аутентификация

### TC-AUTH-001: Успешная регистрация пользователя

**ID**: TC-AUTH-001  
**Приоритет**: P0 (Критический)  
**Тип**: Позитивный  
**Модуль**: Authentication

**Предусловия**:
- База данных доступна
- Email "test@example.com" не существует в системе
- Роль с roleId=2 существует в БД

**Тестовые данные**:
```json
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "Password123",
  "roleId": 2
}
```

**Шаги выполнения**:
1. Отправить POST запрос на `http://localhost:3000/v1/auth/register`
2. Добавить header: `Content-Type: application/json`
3. Добавить body с тестовыми данными
4. Отправить запрос

**Ожидаемый результат**:
- HTTP Status Code: `201 Created`
- Response body содержит:
  - `user` объект с полями: id, name, email, role_id, created_date_time, modified_date_time
  - `tokens` объект с полями: access, refresh
  - Поле `password` НЕ присутствует в ответе
- Пользователь создан в базе данных
- Access token валиден (можно использовать для authenticated запросов)
- Refresh token валиден

**Постусловия**:
- Новый пользователь создан в таблице user
- Email test@example.com занят

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_  
**Примечания**: _[Комментарии]_

---

### TC-AUTH-002: Регистрация с существующим email

**ID**: TC-AUTH-002  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный  
**Модуль**: Authentication

**Предусловия**:
- Пользователь с email "existing@example.com" уже существует в БД

**Тестовые данные**:
```json
{
  "name": "Another User",
  "email": "existing@example.com",
  "password": "Password123",
  "roleId": 2
}
```

**Шаги выполнения**:
1. Отправить POST запрос на `/v1/auth/register`
2. Body: существующий email

**Ожидаемый результат**:
- HTTP Status Code: `400 Bad Request`
- Response body содержит ошибку:
```json
{
  "code": 400,
  "message": "Email already taken" или "Email already exists"
}
```
- Новый пользователь НЕ создан в БД
- Существующий пользователь не изменен

**Постусловия**:
- База данных не изменена

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-AUTH-003: Регистрация с невалидным email

**ID**: TC-AUTH-003  
**Приоритет**: P1 (Высокий)  
**Тип**: Негативный  
**Модуль**: Authentication

**Предусловия**: База данных доступна

**Тестовые данные** (несколько вариантов):

| Test Case | Email Value | Описание |
|-----------|-------------|----------|
| TC-AUTH-003-1 | "invalid-email" | Без @ символа |
| TC-AUTH-003-2 | "test@" | Нет домена |
| TC-AUTH-003-3 | "@example.com" | Нет локальной части |
| TC-AUTH-003-4 | "" | Пустая строка |
| TC-AUTH-003-5 | null | Null значение |

**Шаги выполнения**:
1. Отправить POST запрос на `/v1/auth/register`
2. Body: с каждым из невалидных email значений

**Ожидаемый результат**:
- HTTP Status Code: `400 Bad Request`
- Validation error для поля email
- Пользователь НЕ создан

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-AUTH-004: Регистрация со слабым паролем

**ID**: TC-AUTH-004  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный  
**Модуль**: Authentication

**Тестовые данные**:

| Test Case | Password | Причина невалидности |
|-----------|----------|---------------------|
| TC-AUTH-004-1 | "Pass1" | < 8 символов |
| TC-AUTH-004-2 | "Password" | Нет цифр |
| TC-AUTH-004-3 | "12345678" | Нет букв |
| TC-AUTH-004-4 | "" | Пустая строка |
| TC-AUTH-004-5 | "Pass" | < 8 символов и нет цифр |

**Шаги выполнения**:
1. Отправить POST запрос на `/v1/auth/register`
2. Body: с каждым из слабых паролей

**Ожидаемый результат**:
- HTTP Status Code: `400 Bad Request`
- Validation error для поля password
- Сообщение: "password must be at least 8 characters" или "password must contain at least 1 letter and 1 number"
- Пользователь НЕ создан

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-AUTH-005: Успешный логин

**ID**: TC-AUTH-005  
**Приоритет**: P0 (Критический)  
**Тип**: Позитивный  
**Модуль**: Authentication

**Предусловия**:
- Пользователь зарегистрирован с credentials:
  - Email: "testuser@example.com"
  - Password: "Password123"

**Тестовые данные**:
```json
{
  "email": "testuser@example.com",
  "password": "Password123"
}
```

**Шаги выполнения**:
1. Отправить POST запрос на `/v1/auth/login`
2. Body: валидные credentials

**Ожидаемый результат**:
- HTTP Status Code: `200 OK`
- Response body содержит:
  - `user` объект (без password поля)
  - `tokens` объект с access и refresh tokens
- Access token можно использовать для authenticated requests
- Refresh token можно использовать для получения новых токенов

**Постусловия**:
- Токены активны
- Можно выполнять authenticated requests

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-AUTH-006: Логин с неверным паролем

**ID**: TC-AUTH-006  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный  
**Модуль**: Authentication

**Предусловия**:
- Пользователь существует с email "testuser@example.com"
- Правильный пароль: "Password123"

**Тестовые данные**:
```json
{
  "email": "testuser@example.com",
  "password": "WrongPassword123"
}
```

**Шаги выполнения**:
1. Отправить POST запрос на `/v1/auth/login`
2. Body: неверный пароль

**Ожидаемый результат**:
- HTTP Status Code: `401 Unauthorized`
- Response body:
```json
{
  "code": 401,
  "message": "Invalid email or password"
}
```
- Сообщение НЕ указывает, что именно неверно (security best practice)
- Токены НЕ выданы

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-AUTH-007: Логин с несуществующим email

**ID**: TC-AUTH-007  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный  
**Модуль**: Authentication

**Предусловия**:
- Email "nonexistent@example.com" НЕ существует в системе

**Тестовые данные**:
```json
{
  "email": "nonexistent@example.com",
  "password": "Password123"
}
```

**Шаги выполнения**:
1. Отправить POST запрос на `/v1/auth/login`
2. Body: несуществующий email

**Ожидаемый результат**:
- HTTP Status Code: `401 Unauthorized`
- Response body:
```json
{
  "code": 401,
  "message": "Invalid email or password"
}
```
- Сообщение то же самое, что и при неверном пароле (security)

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-AUTH-008: Rate limiting на auth endpoints

**ID**: TC-AUTH-008  
**Приоритет**: P0 (Критический)  
**Тип**: Security  
**Модуль**: Authentication

**Предусловия**:
- NODE_ENV=production
- Rate limiter настроен (20 requests / 15 minutes)

**Шаги выполнения**:
1. Отправить 20 неудачных POST запросов на `/v1/auth/login` с одного IP
   - Использовать неверные credentials каждый раз
2. Отправить 21-й запрос

**Ожидаемый результат**:
- Первые 20 запросов: HTTP Status Code `401 Unauthorized`
- 21-й запрос: HTTP Status Code `429 Too Many Requests`
- Response body 21-го запроса:
```json
{
  "code": 429,
  "message": "Too many requests, please try again later"
}
```
- После 15 минут ожидания можно снова делать запросы

**Примечание**: В development mode rate limiting НЕ применяется

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-AUTH-009: Forgot password flow

**ID**: TC-AUTH-009  
**Приоритет**: P1 (Высокий)  
**Тип**: Позитивный  
**Модуль**: Authentication

**Предусловия**:
- Пользователь с email "testuser@example.com" существует
- SMTP сервер настроен и доступен

**Тестовые данные**:
```json
{
  "email": "testuser@example.com"
}
```

**Шаги выполнения**:
1. Отправить POST запрос на `/v1/auth/forgot-password`
2. Body: существующий email
3. Проверить SMTP сервер / inbox

**Ожидаемый результат**:
- HTTP Status Code: `200 OK`
- Response body:
```json
{
  "success": true
}
```
- Email отправлен на указанный адрес
- Email содержит ссылку с reset token
- Token валиден и может быть использован в течение 10 минут

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-AUTH-010: Reset password с валидным токеном

**ID**: TC-AUTH-010  
**Приоритет**: P1 (Высокий)  
**Тип**: Позитивный  
**Модуль**: Authentication

**Предусловия**:
- Выполнен TC-AUTH-009
- Reset token получен (< 10 минут назад)

**Тестовые данные**:
- Token: [из email]
- New password: "NewPassword456"

**Шаги выполнения**:
1. Отправить POST запрос на `/v1/auth/reset-password?token={RESET_TOKEN}`
2. Body:
```json
{
  "password": "NewPassword456"
}
```
3. Попробовать залогиниться с новым паролем

**Ожидаемый результат**:
- HTTP Status Code: `200 OK`
- Response body:
```json
{
  "success": true
}
```
- Пароль обновлен в БД (хешированный)
- Можно залогиниться с новым паролем "NewPassword456"
- Старый пароль "Password123" больше не работает
- Reset token стал недействительным (повторное использование должно fail)

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-AUTH-011: Reset password с истекшим токеном

**ID**: TC-AUTH-011  
**Приоритет**: P1 (Высокий)  
**Тип**: Негативный  
**Модуль**: Authentication

**Предусловия**:
- Reset token был создан > 10 минут назад (истек)

**Тестовые данные**:
- Token: [истекший токен]
- New password: "NewPassword456"

**Шаги выполнения**:
1. Подождать 11 минут после создания reset token
2. Отправить POST запрос на `/v1/auth/reset-password?token={EXPIRED_TOKEN}`
3. Body:
```json
{
  "password": "NewPassword456"
}
```

**Ожидаемый результат**:
- HTTP Status Code: `401 Unauthorized`
- Response body содержит сообщение об ошибке
- Пароль НЕ обновлен в БД
- Старый пароль продолжает работать

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

## Модуль: Управление пользователями

### TC-USER-001: Получение всех пользователей (ADMIN)

**ID**: TC-USER-001  
**Приоритет**: P0 (Критический)  
**Тип**: Позитивный  
**Модуль**: Users

**Предусловия**:
- Залогинен как пользователь с ролью ADMIN
- В БД существует минимум 1 пользователь

**Шаги выполнения**:
1. Получить access token через логин как ADMIN
2. Отправить GET запрос на `/v1/users`
3. Headers:
   - `Authorization: Bearer {ADMIN_ACCESS_TOKEN}`

**Ожидаемый результат**:
- HTTP Status Code: `200 OK`
- Response body содержит:
```json
{
  "users": [
    {
      "id": 1,
      "name": "User Name",
      "email": "user@example.com",
      "role_id": 2,
      "created_date_time": "2026-03-31T12:00:00.000Z",
      "modified_date_time": "2026-03-31T12:00:00.000Z"
    }
  ]
}
```
- Массив users содержит всех пользователей
- Поле password НЕ присутствует
- По умолчанию применена пагинация (limit=10, page=1)

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-USER-002: Получение всех пользователей (USER)

**ID**: TC-USER-002  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный (Security)  
**Модуль**: Users

**Предусловия**:
- Залогинен как пользователь с ролью USER (не ADMIN)

**Шаги выполнения**:
1. Получить access token через логин как USER
2. Отправить GET запрос на `/v1/users`
3. Headers:
   - `Authorization: Bearer {USER_ACCESS_TOKEN}`

**Ожидаемый результат**:
- HTTP Status Code: `403 Forbidden`
- Response body:
```json
{
  "code": 403,
  "message": "Forbidden" или "Access denied"
}
```
- Данные пользователей НЕ возвращены

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-USER-003: Получение пользователя по ID (собственного)

**ID**: TC-USER-003  
**Приоритет**: P0 (Критический)  
**Тип**: Позитивный  
**Модуль**: Users

**Предусловия**:
- Залогинен как USER с userId=5

**Шаги выполнения**:
1. Получить access token через логин
2. Отправить GET запрос на `/v1/users/5` (свой ID)
3. Headers:
   - `Authorization: Bearer {ACCESS_TOKEN}`

**Ожидаемый результат**:
- HTTP Status Code: `200 OK`
- Response body содержит:
```json
{
  "user": {
    "id": 5,
    "name": "Current User",
    "email": "current@example.com",
    "role_id": 2,
    "created_date_time": "...",
    "modified_date_time": "..."
  }
}
```
- Поле password отсутствует
- Данные соответствуют текущему пользователю

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-USER-004: Получение чужого пользователя (USER роль)

**ID**: TC-USER-004  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный (Security)  
**Модуль**: Users

**Предусловия**:
- Залогинен как USER с userId=5
- В БД существует пользователь с userId=10

**Шаги выполнения**:
1. Получить access token через логин как USER (id=5)
2. Отправить GET запрос на `/v1/users/10` (чужой ID)
3. Headers:
   - `Authorization: Bearer {ACCESS_TOKEN}`

**Ожидаемый результат**:
- HTTP Status Code: `403 Forbidden`
- Response body:
```json
{
  "code": 403,
  "message": "Forbidden"
}
```
- Данные чужого пользователя НЕ возвращены

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-USER-005: Обновление своих данных

**ID**: TC-USER-005  
**Приоритет**: P0 (Критический)  
**Тип**: Позитивный  
**Модуль**: Users

**Предусловия**:
- Залогинен как USER с userId=5
- Текущие данные: name="Old Name", email="old@example.com"

**Тестовые данные**:
```json
{
  "name": "Updated Name",
  "email": "updated@example.com"
}
```

**Шаги выполнения**:
1. Отправить PATCH запрос на `/v1/users/5`
2. Headers:
   - `Authorization: Bearer {ACCESS_TOKEN}`
3. Body: обновленные данные
4. Проверить обновление через GET `/v1/users/5`

**Ожидаемый результат**:
- HTTP Status Code: `200 OK`
- Response body содержит обновленные данные
- modified_date_time обновлен
- В БД данные обновлены
- При последующем GET запросе видны новые данные

**Постусловия**:
- Пользователь обновлен в БД

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-USER-006: Обновление с дублирующимся email

**ID**: TC-USER-006  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный  
**Модуль**: Users

**Предусловия**:
- Существует пользователь А с email="existing@example.com"
- Существует пользователь Б с email="user@example.com"
- Залогинен как пользователь Б

**Тестовые данные**:
```json
{
  "email": "existing@example.com"
}
```

**Шаги выполнения**:
1. Отправить PATCH запрос на `/v1/users/{userId_B}`
2. Body: email который уже используется пользователем А

**Ожидаемый результат**:
- HTTP Status Code: `400 Bad Request`
- Response body содержит сообщение:
```json
{
  "code": 400,
  "message": "Email already taken"
}
```
- Email пользователя Б НЕ изменен
- Email пользователя А не затронут

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-USER-007: Удаление пользователя (ADMIN)

**ID**: TC-USER-007  
**Приоритет**: P0 (Критический)  
**Тип**: Позитивный  
**Модуль**: Users

**Предусловия**:
- Залогинен как ADMIN
- Существует пользователь с userId=10

**Шаги выполнения**:
1. Отправить DELETE запрос на `/v1/users/10`
2. Headers:
   - `Authorization: Bearer {ADMIN_ACCESS_TOKEN}`
3. Попробовать получить удаленного пользователя через GET `/v1/users/10`

**Ожидаемый результат**:
- HTTP Status Code: `200 OK`
- Response body:
```json
{
  "success": true
}
```
- Пользователь удален из БД
- Последующий GET запрос возвращает `404 Not Found`

**Постусловия**:
- Пользователь с userId=10 удален

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-USER-008: Удаление несуществующего пользователя

**ID**: TC-USER-008  
**Приоритет**: P1 (Высокий)  
**Тип**: Негативный  
**Модуль**: Users

**Предусловия**:
- Залогинен как ADMIN
- Пользователь с userId=99999 НЕ существует

**Шаги выполнения**:
1. Отправить DELETE запрос на `/v1/users/99999`
2. Headers:
   - `Authorization: Bearer {ADMIN_ACCESS_TOKEN}`

**Ожидаемый результат**:
- HTTP Status Code: `404 Not Found`
- Response body:
```json
{
  "code": 404,
  "message": "User not found"
}
```

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-USER-009: Пагинация списка пользователей

**ID**: TC-USER-009  
**Приоритет**: P1 (Высокий)  
**Тип**: Позитивный  
**Модуль**: Users

**Предусловия**:
- В БД ровно 25 пользователей
- Залогинен как ADMIN

**Шаги выполнения**:
1. GET `/v1/users?page=1&limit=10`
2. GET `/v1/users?page=2&limit=10`
3. GET `/v1/users?page=3&limit=10`
4. GET `/v1/users?page=4&limit=10`

**Ожидаемый результат**:

**Страница 1**:
- 10 пользователей в массиве

**Страница 2**:
- 10 пользователей (следующие)

**Страница 3**:
- 5 пользователей

**Страница 4**:
- 0 пользователей или пустой массив

**Response должен содержать** (если реализовано):
- totalResults: 25
- totalPages: 3
- currentPage: X

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-USER-010: Фильтрация пользователей

**ID**: TC-USER-010  
**Приоритет**: P2 (Средний)  
**Тип**: Позитивный  
**Модуль**: Users

**Предусловия**:
- Залогинен как ADMIN
- В БД есть пользователи с разными именами, emails и ролями

**Тестовые данные**:
- Пользователь 1: name="John Doe", email="john@example.com", roleId=2
- Пользователь 2: name="Jane Smith", email="jane@example.com", roleId=1
- Пользователь 3: name="John Smith", email="jsmith@example.com", roleId=2

**Шаги выполнения**:
1. GET `/v1/users?name=John` - должен вернуть пользователей 1 и 3
2. GET `/v1/users?email=jane@example.com` - должен вернуть пользователя 2
3. GET `/v1/users?roleId=2` - должен вернуть пользователей 1 и 3
4. GET `/v1/users?name=John&roleId=2` - должен вернуть пользователей 1 и 3

**Ожидаемый результат**:
- Каждый запрос возвращает только соответствующих пользователей
- Фильтры работают корректно
- Комбинация фильтров работает по AND логике

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-USER-011: Сортировка пользователей

**ID**: TC-USER-011  
**Приоритет**: P2 (Средний)  
**Тип**: Позитивный  
**Модуль**: Users

**Предусловия**:
- Залогинен как ADMIN
- В БД несколько пользователей с разными именами

**Шаги выполнения**:
1. GET `/v1/users?sortBy=name:asc`
2. GET `/v1/users?sortBy=name:desc`
3. GET `/v1/users?sortBy=created_date_time:desc`

**Ожидаемый результат**:
- Пользователи отсортированы по указанному полю
- `:asc` - по возрастанию (A-Z, старые-новые)
- `:desc` - по убыванию (Z-A, новые-старые)

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

## Модуль: JWT Tokens

### TC-JWT-001: Доступ без токена

**ID**: TC-JWT-001  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный (Security)  
**Модуль**: JWT

**Предусловия**: Нет

**Шаги выполнения**:
1. Отправить GET запрос на `/v1/users`
2. БЕЗ Authorization header

**Ожидаемый результат**:
- HTTP Status Code: `401 Unauthorized`
- Response body:
```json
{
  "code": 401,
  "message": "Please authenticate" или "Unauthorized"
}
```

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-JWT-002: Доступ с невалидным токеном

**ID**: TC-JWT-002  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный (Security)  
**Модуль**: JWT

**Тестовые данные**:
- Invalid token: "invalid.token.here"

**Шаги выполнения**:
1. Отправить GET запрос на `/v1/users`
2. Headers:
   - `Authorization: Bearer invalid.token.here`

**Ожидаемый результат**:
- HTTP Status Code: `401 Unauthorized`
- Сообщение об ошибке токена

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-JWT-003: Доступ с истекшим токеном

**ID**: TC-JWT-003  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный  
**Модуль**: JWT

**Предусловия**:
- Access token создан > 30 минут назад (истек)

**Шаги выполнения**:
1. Получить access token
2. Подождать 31 минуту
3. Отправить GET запрос на `/v1/users` с этим токеном

**Ожидаемый результат**:
- HTTP Status Code: `401 Unauthorized`
- Сообщение: "Token expired" или подобное

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-JWT-004: Refresh token flow

**ID**: TC-JWT-004  
**Приоритет**: P1 (Высокий)  
**Тип**: Позитивный  
**Модуль**: JWT

**Предусловия**:
- Пользователь залогинен
- Есть refresh token

**Шаги выполнения**:
1. Получить access и refresh tokens при логине
2. Дождаться истечения access token (> 30 минут)
3. Отправить POST запрос на `/v1/auth/refresh-tokens` (если endpoint реализован)
4. Body:
```json
{
  "refreshToken": "{REFRESH_TOKEN}"
}
```

**Ожидаемый результат**:
- HTTP Status Code: `200 OK`
- Новые access и refresh tokens получены
- Новый access token работает для authenticated requests

**Примечание**: Этот endpoint может быть не реализован в текущей версии (проверить в routes)

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

## Модуль: Безопасность

### TC-SEC-001: SQL Injection в email поле

**ID**: TC-SEC-001  
**Приоритет**: P0 (Критический)  
**Тип**: Security  
**Модуль**: Security

**Тестовые данные** (различные SQL injection payloads):
```
' OR '1'='1
' OR '1'='1' --
' OR '1'='1' /*
admin'--
' UNION SELECT * FROM user--
```

**Шаги выполнения**:
1. Отправить POST запрос на `/v1/auth/login`
2. Body (для каждого payload):
```json
{
  "email": "' OR '1'='1",
  "password": "anything"
}
```

**Ожидаемый результат**:
- HTTP Status Code: `400 Bad Request` или `401 Unauthorized`
- SQL injection НЕ выполнен
- Ошибка валидации или authentication error
- Все пользователи в БД в безопасности
- Нет утечки данных

**Проверка**:
- Проверить логи на наличие SQL errors
- Проверить, что БД не была скомпрометирована

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-SEC-002: XSS атака в поле name

**ID**: TC-SEC-002  
**Приоритет**: P0 (Критический)  
**Тип**: Security  
**Модуль**: Security

**Тестовые данные** (XSS payloads):
```
<script>alert('xss')</script>
<img src=x onerror=alert('xss')>
<svg onload=alert('xss')>
javascript:alert('xss')
```

**Шаги выполнения**:
1. Отправить POST запрос на `/v1/auth/register`
2. Body (для каждого payload):
```json
{
  "name": "<script>alert('xss')</script>",
  "email": "xsstest@example.com",
  "password": "Password123",
  "roleId": 2
}
```
3. Получить созданного пользователя через GET endpoint
4. Проверить Swagger UI (если отображает данные)

**Ожидаемый результат**:
- Скрипт санитизирован (xss-clean middleware)
- Данные сохранены как обычный текст (escaped)
- При получении данных скрипт не выполняется
- Возвращается: `&lt;script&gt;alert('xss')&lt;/script&gt;` или аналогично

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-SEC-003: JWT Token Manipulation

**ID**: TC-SEC-003  
**Приоритет**: P0 (Критический)  
**Тип**: Security  
**Модуль**: Security

**Предусловия**:
- Получен валидный JWT token для USER (roleId: 2)

**Шаги выполнения**:
1. Декодировать JWT token (используя jwt.io или библиотеку)
2. Изменить payload:
   - Изменить `roleId: 2` на `roleId: 1` (ADMIN)
   - Или изменить `userId` на другой
3. Создать новый token с тем же secret (или без re-signing)
4. Отправить запрос с модифицированным токеном на ADMIN-only endpoint

**Ожидаемый результат**:
- HTTP Status Code: `401 Unauthorized`
- Сообщение: "Invalid token" или "Token verification failed"
- Signature verification failed
- Доступ НЕ получен

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-SEC-004: Rate Limiting bypass attempt

**ID**: TC-SEC-004  
**Приоритет**: P1 (Высокий)  
**Тип**: Security  
**Модуль**: Security

**Предусловия**:
- NODE_ENV=production
- Rate limiting активен

**Шаги выполнения**:
1. Выполнить 20 неудачных логинов с IP адреса A
2. Получить 429 error
3. Попытаться обойти используя:
   - Другой IP адрес
   - Другой User-Agent
   - Proxy
   - VPN
4. Проверить, применяется ли rate limiting

**Ожидаемый результат**:
- Rate limiting применяется корректно
- Bypass попытки не работают (зависит от implementation)
- Если rate limiting по IP - смена IP позволяет, но это expected behavior

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

## Модуль: Роли и права доступа

### TC-ROLE-001: Создание роли (ADMIN)

**ID**: TC-ROLE-001  
**Приоритет**: P1 (Высокий)  
**Тип**: Позитивный  
**Модуль**: Roles

**Предусловия**:
- Залогинен как ADMIN

**Тестовые данные**:
```json
{
  "name": "Moderator",
  "description": "Moderator role with limited admin rights"
}
```

**Шаги выполнения**:
1. POST `/v1/roles`
2. Headers:
   - `Authorization: Bearer {ADMIN_ACCESS_TOKEN}`
3. Body: тестовые данные

**Ожидаемый результат**:
- HTTP Status Code: `201 Created`
- Response body содержит созданную роль с id
- Роль создана в БД
- Можно получить роль через GET `/v1/roles/{roleId}`

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-ROLE-002: Создание роли (USER)

**ID**: TC-ROLE-002  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный (Security)  
**Модуль**: Roles

**Предусловия**:
- Залогинен как USER (не ADMIN)

**Шаги выполнения**:
1. POST `/v1/roles`
2. Headers:
   - `Authorization: Bearer {USER_ACCESS_TOKEN}`
3. Body:
```json
{
  "name": "Hacker Role",
  "description": "Trying to create role"
}
```

**Ожидаемый результат**:
- HTTP Status Code: `403 Forbidden`
- Роль НЕ создана
- Authorization check предотвратил создание

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-ROLE-003: Получение списка ролей (ADMIN)

**ID**: TC-ROLE-003  
**Приоритет**: P1 (Высокий)  
**Тип**: Позитивный  
**Модуль**: Roles

**Предусловия**:
- Залогинен как ADMIN
- В БД минимум 2 роли (admin, user)

**Шаги выполнения**:
1. GET `/v1/roles`
2. Headers:
   - `Authorization: Bearer {ADMIN_ACCESS_TOKEN}`

**Ожидаемый результат**:
- HTTP Status Code: `200 OK`
- Response содержит массив всех ролей
- Каждая роль содержит: id, name, description, timestamps

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-ROLE-004: Удаление роли с привязанными пользователями

**ID**: TC-ROLE-004  
**Приоритет**: P0 (Критический)  
**Тип**: Негативный / Edge Case  
**Модуль**: Roles

**Предусловия**:
- Залогинен как ADMIN
- Существует роль с roleId=2
- К этой роли привязаны пользователи (role_id=2)

**Шаги выполнения**:
1. DELETE `/v1/roles/2`
2. Headers:
   - `Authorization: Bearer {ADMIN_ACCESS_TOKEN}`
3. Проверить состояние пользователей с role_id=2

**Ожидаемый результат** (один из вариантов):

**Вариант A - Предотвращение удаления**:
- HTTP Status Code: `400 Bad Request`
- Сообщение: "Cannot delete role with associated users"
- Роль НЕ удалена
- Пользователи не затронуты

**Вариант B - CASCADE DELETE**:
- HTTP Status Code: `200 OK`
- Роль удалена
- Все пользователи с role_id=2 также удалены (CASCADE)

**Вариант C - SET NULL** (если поддерживается):
- Роль удалена
- role_id пользователей установлен в NULL

**Важно**: Проверить фактическое поведение и задокументировать!

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_  
**Риск**: HIGH - возможна потеря данных!

---

## Модуль: Валидация

### TC-VAL-001: Пустое тело запроса

**ID**: TC-VAL-001  
**Приоритет**: P1 (Высокий)  
**Тип**: Негативный  
**Модуль**: Validation

**Шаги выполнения**:
1. POST `/v1/auth/register`
2. Body: `{}`

**Ожидаемый результат**:
- HTTP Status Code: `400 Bad Request`
- Response содержит список всех обязательных полей:
```json
{
  "code": 400,
  "message": "\"name\" is required, \"email\" is required, \"password\" is required, \"roleId\" is required"
}
```

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-VAL-002: Дополнительные поля в запросе

**ID**: TC-VAL-002  
**Приоритет**: P2 (Средний)  
**Тип**: Edge Case  
**Модуль**: Validation

**Тестовые данные**:
```json
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "Password123",
  "roleId": 2,
  "extraField": "should be ignored",
  "anotherField": 123
}
```

**Шаги выполнения**:
1. POST `/v1/auth/register`
2. Body: с дополнительными полями

**Ожидаемый результат**:
- Либо `201` и дополнительные поля игнорируются
- Либо `400` и validation error (зависит от Joi config)
- В БД сохранены только валидные поля

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-VAL-003: Типы данных в запросе

**ID**: TC-VAL-003  
**Приоритет**: P1 (Высокий)  
**Тип**: Негативный  
**Модуль**: Validation

**Тестовые данные**:
```json
{
  "name": 123,
  "email": "test@example.com",
  "password": "Password123",
  "roleId": "not-a-number"
}
```

**Шаги выполнения**:
1. POST `/v1/auth/register`
2. Body: неверные типы данных

**Ожидаемый результат**:
- HTTP Status Code: `400 Bad Request`
- Validation errors для полей name и roleId
- Указание на ожидаемые типы данных

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

## Модуль: База данных

### TC-DB-001: Проверка подключения к БД

**ID**: TC-DB-001  
**Приоритет**: P0 (Критический)  
**Тип**: Integration  
**Модуль**: Database

**Предусловия**:
- PostgreSQL запущен
- Credentials в .env корректны
- База данных создана

**Шаги выполнения**:
1. Запустить приложение: `npm run dev`
2. Проверить логи консоли

**Ожидаемый результат**:
- Приложение запускается без ошибок
- В логах сообщение: "App is listening on port 3000"
- Sequelize sync выполнен успешно
- Нет ошибок подключения к БД

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-DB-002: Обработка потери соединения с БД

**ID**: TC-DB-002  
**Приоритет**: P1 (Высокий)  
**Тип**: Negative / Resilience  
**Модуль**: Database

**Предусловия**:
- Приложение запущено и работает

**Шаги выполнения**:
1. Остановить PostgreSQL: `sudo systemctl stop postgresql`
2. Отправить GET запрос на `/v1/users`
3. Проверить логи
4. Запустить PostgreSQL обратно
5. Проверить, восстановилось ли подключение

**Ожидаемый результат**:
- HTTP Status Code: `500 Internal Server Error`
- Сообщение об ошибке (без деталей подключения в production)
- Приложение не падает (остается запущенным)
- После восстановления БД приложение продолжает работать
- Или требуется restart (задокументировать поведение)

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-DB-003: Connection pool exhaustion

**ID**: TC-DB-003  
**Приоритет**: P1 (Высокий)  
**Тип**: Performance / Stress  
**Модуль**: Database

**Предусловия**:
- Connection pool: max=10

**Шаги выполнения**:
1. Отправить 50 concurrent GET запросов на `/v1/users`
2. Использовать инструмент типа JMeter или k6
3. Мониторить connection pool usage

**Ожидаемый результат**:
- Все 50 запросов обработаны успешно
- Connection pool управляет соединениями корректно
- Таймауты не возникают
- Или возникают таймауты, но обрабатываются gracefully (500 error)

**Метрики**:
- Response time должен быть разумным (< 1s)
- Нет connection leaks

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

## Модуль: API общие

### TC-API-001: Несуществующий endpoint

**ID**: TC-API-001  
**Приоритет**: P1 (Высокий)  
**Тип**: Негативный  
**Модуль**: API

**Шаги выполнения**:
1. GET `/v1/nonexistent-endpoint`

**Ожидаемый результат**:
- HTTP Status Code: `404 Not Found`
- Response body:
```json
{
  "code": 404,
  "message": "Not found"
}
```

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-API-002: Неподдерживаемый HTTP метод

**ID**: TC-API-002  
**Приоритет**: P2 (Средний)  
**Тип**: Негативный  
**Модуль**: API

**Шаги выполнения**:
1. PUT `/v1/auth/login` (вместо POST)
2. Или OPTIONS `/v1/users` (если не поддерживается)

**Ожидаемый результат**:
- HTTP Status Code: `404 Not Found` или `405 Method Not Allowed`

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-API-003: CORS headers

**ID**: TC-API-003  
**Приоритет**: P1 (Высокий)  
**Тип**: Configuration  
**Модуль**: API

**Шаги выполнения**:
1. Отправить OPTIONS запрос на `/v1/users`
2. Headers:
   - `Origin: http://example.com`
   - `Access-Control-Request-Method: GET`

**Ожидаемый результат**:
- HTTP Status Code: `200 OK` или `204 No Content`
- Response headers содержат:
  - `Access-Control-Allow-Origin: *` (или конкретный origin)
  - `Access-Control-Allow-Methods: GET,POST,PATCH,DELETE`
  - `Access-Control-Allow-Headers: ...`

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-API-004: Content-Type validation

**ID**: TC-API-004  
**Приоритет**: P2 (Средний)  
**Тип**: Негативный  
**Модуль**: API

**Шаги выполнения**:
1. POST `/v1/auth/register`
2. Headers:
   - `Content-Type: text/plain`
3. Body: валидный JSON

**Ожидаемый результат**:
- HTTP Status Code: `400 Bad Request` или `415 Unsupported Media Type`
- Или запрос обработан (если Express не строгий с Content-Type)

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-API-005: Large payload

**ID**: TC-API-005  
**Приоритет**: P2 (Средний)  
**Тип**: Negative / Security  
**Модуль**: API

**Шаги выполнения**:
1. POST `/v1/auth/register`
2. Body: очень большой JSON payload (> 10MB)
   - Например, name с 10 миллионами символов

**Ожидаемый результат**:
- HTTP Status Code: `413 Payload Too Large` (если есть лимит)
- Или `400 Bad Request` (validation)
- Или timeout
- Приложение не падает
- Memory leak не возникает

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

## Модуль: Error Handling

### TC-ERR-001: Uncaught exception handling

**ID**: TC-ERR-001  
**Приоритет**: P1 (Высокий)  
**Тип**: Negative  
**Модуль**: Error Handling

**Шаги выполнения**:
1. Trigger uncaught exception (может потребоваться специальный test endpoint)
2. Проверить поведение приложения
3. Проверить логи

**Ожидаемый результат**:
- Сервер логирует ошибку (winston)
- Graceful shutdown выполняется
- Или сервер продолжает работать с правильной обработкой ошибки
- Client получает `500 Internal Server Error`

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-ERR-002: Error response в development mode

**ID**: TC-ERR-002  
**Приоритет**: P2 (Средний)  
**Тип**: Configuration  
**Модуль**: Error Handling

**Предусловия**:
- NODE_ENV=development

**Шаги выполнения**:
1. Вызвать endpoint, который генерирует ошибку
   - Например: GET `/v1/users/99999` (несуществующий user)

**Ожидаемый результат**:
- Response содержит stack trace
- Больше деталей для debugging

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-ERR-003: Error response в production mode

**ID**: TC-ERR-003  
**Приоритет**: P0 (Критический)  
**Тип**: Security / Configuration  
**Модуль**: Error Handling

**Предусловия**:
- NODE_ENV=production

**Шаги выполнения**:
1. Вызвать endpoint, который генерирует ошибку

**Ожидаемый результат**:
- Response НЕ содержит stack trace
- Response НЕ содержит sensitive information
- Только:
```json
{
  "code": 500,
  "message": "Internal server error"
}
```

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

## Модуль: Swagger Documentation

### TC-DOC-001: Swagger UI доступен

**ID**: TC-DOC-001  
**Приоритет**: P2 (Средний)  
**Тип**: Functional  
**Модуль**: Documentation

**Шаги выполнения**:
1. Запустить приложение
2. Открыть браузер
3. Перейти на `http://localhost:3000/v1/docs`

**Ожидаемый результат**:
- HTTP Status Code: `200 OK`
- Swagger UI загружается
- Все endpoints перечислены:
  - Auth endpoints (4)
  - User endpoints (5)
  - Role endpoints (5)
- Можно развернуть каждый endpoint и увидеть детали
- Schemas определены

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-DOC-002: Try it out в Swagger

**ID**: TC-DOC-002  
**Приоритет**: P3 (Низкий)  
**Тип**: Functional  
**Модуль**: Documentation

**Шаги выполнения**:
1. Открыть Swagger UI
2. Развернуть `/v1/auth/register` endpoint
3. Нажать "Try it out"
4. Заполнить request body
5. Нажать "Execute"

**Ожидаемый результат**:
- Запрос выполняется
- Response отображается в UI
- Можно скопировать curl команду
- Status code правильный

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

## Дополнительные тест-кейсы

### TC-MISC-001: Проверка Security Headers

**ID**: TC-MISC-001  
**Приоритет**: P1 (Высокий)  
**Тип**: Security  
**Модуль**: Security

**Шаги выполнения**:
1. Отправить GET запрос на любой endpoint
2. Проверить response headers

**Ожидаемый результат**:
Response headers должны включать (helmet middleware):
- `X-DNS-Prefetch-Control`
- `X-Frame-Options: DENY`
- `Strict-Transport-Security` (если HTTPS)
- `X-Download-Options: noopen`
- `X-Content-Type-Options: nosniff`
- `X-XSS-Protection`

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-MISC-002: Compression работает

**ID**: TC-MISC-002  
**Приоритет**: P2 (Средний)  
**Тип**: Performance  
**Модуль**: Performance

**Шаги выполнения**:
1. GET `/v1/users` (должен вернуть большой response)
2. Headers:
   - `Accept-Encoding: gzip`
3. Проверить response headers

**Ожидаемый результат**:
- Response header содержит: `Content-Encoding: gzip`
- Response size меньше, чем без compression
- Data корректно декодируется

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

### TC-MISC-003: Morgan logging работает

**ID**: TC-MISC-003  
**Приоритет**: P2 (Средний)  
**Тип**: Configuration  
**Модуль**: Logging

**Шаги выполнения**:
1. Отправить несколько requests к API
2. Проверить console logs или log files

**Ожидаемый результат**:
- Каждый request залогирован
- Лог содержит: method, url, status code, response time
- Формат: `GET /v1/users 200 45ms`

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_

---

## Матрица трассируемости

| Требование | Тест-кейсы | Статус |
|------------|------------|--------|
| FR-1.1 Register | TC-AUTH-001, TC-AUTH-002, TC-AUTH-003, TC-AUTH-004 | - |
| FR-1.2 Login | TC-AUTH-005, TC-AUTH-006, TC-AUTH-007, TC-AUTH-008 | - |
| FR-1.3 Forgot Password | TC-AUTH-009 | - |
| FR-1.4 Reset Password | TC-AUTH-010, TC-AUTH-011 | - |
| FR-2.1 Create User | - | TODO |
| FR-2.2 Get Users | TC-USER-001, TC-USER-002, TC-USER-009, TC-USER-010, TC-USER-011 | - |
| FR-2.3 Get User by ID | TC-USER-003, TC-USER-004, TC-USER-008 | - |
| FR-2.4 Update User | TC-USER-005, TC-USER-006 | - |
| FR-2.5 Delete User | TC-USER-007, TC-USER-008 | - |
| FR-3.1 Create Role | TC-ROLE-001, TC-ROLE-002 | - |
| FR-3.2 Get Roles | TC-ROLE-003 | - |
| FR-3.5 Delete Role | TC-ROLE-004 | - |
| NFR-1.1 JWT Auth | TC-JWT-001, TC-JWT-002, TC-JWT-003, TC-JWT-004 | - |
| NFR-1.3 Rate Limiting | TC-AUTH-008, TC-SEC-004 | - |
| NFR-1.4 Security | TC-SEC-001, TC-SEC-002, TC-SEC-003, TC-MISC-001 | - |
| NFR-3.1 Error Handling | TC-ERR-001, TC-ERR-002, TC-ERR-003 | - |
| NFR-5.3 Documentation | TC-DOC-001, TC-DOC-002 | - |

---

## Статистика

**Общее количество тест-кейсов**: 35+  
**По приоритетам**:
- P0 (Критический): 16
- P1 (Высокий): 13
- P2 (Средний): 6
- P3 (Низкий): 1

**По типам**:
- Позитивные: 12
- Негативные: 18
- Security: 5
- Performance: 3
- Integration: 2

**По модулям**:
- Authentication: 11
- Users: 11
- JWT: 4
- Security: 4
- Roles: 4
- Validation: 3
- Database: 3
- API: 5
- Error Handling: 3
- Documentation: 2

---

## Шаблон для новых тест-кейсов

```markdown
### TC-XXX-000: Название тест-кейса

**ID**: TC-XXX-000  
**Приоритет**: P0/P1/P2/P3  
**Тип**: Позитивный/Негативный/Security/Performance  
**Модуль**: ModuleName

**Предусловия**:
- Условие 1
- Условие 2

**Тестовые данные**:
[JSON или описание]

**Шаги выполнения**:
1. Шаг 1
2. Шаг 2
3. Шаг 3

**Ожидаемый результат**:
- Результат 1
- Результат 2

**Постусловия**:
- Состояние системы после теста

**Фактический результат**: _[Заполняется при выполнении]_  
**Статус**: _[Pass/Fail/Blocked]_  
**Примечания**: _[Опционально]_
```

---

**Версия документа**: 1.0  
**Последнее обновление**: 31 марта 2026  
**Автор**: QA Team
