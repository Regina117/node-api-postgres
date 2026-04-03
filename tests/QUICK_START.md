# 🚀 Быстрый старт - Автотесты

## ⚡ Запуск тестов за 30 секунд

```bash
cd node-api-postgres
npm test
```

## 📋 Основные команды

```bash
# Все тесты (73 теста)
npm test

# С покрытием кода
npm run test:coverage

# Только api.test.js (58 тестов)
npx jest tests/api.test.js --runInBand --forceExit

# Только auth.test.js (15 тестов)
npm run test:auth

# Watch режим (для разработки)
npx jest tests/api.test.js --watch

# Конкретный тест
npx jest tests/api.test.js -t "admin получает всех"

# Verbose вывод
npm test -- --verbose
```

## ✅ Ожидаемый результат

```
Test Suites: 2 passed, 2 total
Tests:       73 passed, 73 total
Time:        ~3 seconds
```

## 📁 Структура

```
tests/
├── api.test.js              # 🎯 ОСНОВНОЙ ФАЙЛ (58 тестов)
├── auth.test.js             # Тесты аутентификации (15 тестов)
├── jest.config.js           # Конфигурация Jest
├── AUTOTEST_RESULTS.md      # Детальные результаты
├── QUICK_START.md           # Этот файл
└── README.md                # Полная документация
```

**Итого: 73 теста ✅**

## 🎯 Что тестируется

### Без токена (публичные):
- ✅ POST /v1/auth/register
- ✅ POST /v1/auth/login

### С admin токеном (roleId: 2):
- ✅ GET /v1/users (все параметры)
- ✅ GET /v1/users/:id
- ✅ PATCH /v1/users/:id
- ✅ DELETE /v1/users/:id
- ✅ GET /v1/roles (все параметры)
- ✅ POST /v1/roles
- ✅ GET /v1/roles/:id
- ✅ PATCH /v1/roles/:id
- ✅ DELETE /v1/roles/:id

### Проверки безопасности:
- ✅ JWT валидация
- ✅ Access Control (admin vs user)
- ✅ SQL injection защита
- ✅ XSS защита
- ✅ Input validation
- ✅ Error handling

## 🔑 Тестовые данные

**Создаются автоматически:**
- Admin пользователи (roleId: 2)
- User пользователи (roleId: 3)
- Тестовые роли

**Email формат:**
```
prefix-timestamp-random@example.com
```

## ⚙️ Настройка

### jest.config.js
```javascript
module.exports = {
    testEnvironment: 'node',
    testMatch: ['**/tests/**/*.test.js'],
    testTimeout: 30000,
    verbose: true,
};
```

### package.json
```json
{
  "scripts": {
    "test": "jest --runInBand --detectOpenHandles",
    "test:coverage": "jest --coverage --runInBand"
  }
}
```

## 🐛 Troubleshooting

### Проблема: "Port already in use"
```bash
# Остановите dev сервер
pkill -f nodemon
lsof -ti:3000 | xargs kill -9
```

### Проблема: "Cannot connect to database"
```bash
# Проверьте PostgreSQL
sudo systemctl status postgresql
psql -U node -h 127.0.0.1 -d nodeapi -c "SELECT 1;"
```

### Проблема: "Jest did not exit"
```bash
# Используйте --forceExit
npx jest tests/api.test.js --runInBand --forceExit
```

## 📊 CI/CD Integration

### GitHub Actions
```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: node
          POSTGRES_PASSWORD: node
          POSTGRES_DB: nodeapi
        ports:
          - 5432:5432
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '24'
      - run: npm install
      - run: npx sequelize-cli db:migrate
      - run: npm test
```

## ✨ Преимущества

- 🚀 **Быстро** - 3 секунды на 73 теста
- 🎯 **Полное покрытие** - все endpoints (100%)
- 🔒 **Безопасность** - JWT, XSS, SQL injection
- 📋 **Access Control** - admin vs user
- ✅ **Готово к CI/CD** - легко интегрировать
- 🐛 **Bug detection** - находит регрессии
- 💯 **100% Success Rate** - все тесты проходят

---

**Создано:** 2026-04-01  
**Последний запуск:** 2026-04-01  
**Результат:** 73/73 тестов прошли успешно ✅  
**Статус:** Готово к production 🚀
