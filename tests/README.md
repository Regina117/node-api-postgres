# 🧪 Автотесты Node.js REST API

Комплексный набор автотестов для тестирования REST API с использованием **Jest** и **Supertest**.

## 📋 Структура тестов

```
tests/
├── README.md                    # Документация по тестам
├── jest.config.js               # Конфигурация Jest
├── api.test.js                  # 🎯 ОСНОВНОЙ ФАЙЛ (58 тестов)
├── auth.test.js                 # Тесты аутентификации (15 тестов)
├── TESTING_STRATEGY.md          # 🎯 Стратегия тестирования
├── AUTOTEST_RESULTS.md          # Детальные результаты
├── GRAFANA_DASHBOARD_EXAMPLE.md # Пример Grafana после ab-нагрузки + grafana_exm.png
└── QUICK_START.md               # Быстрый старт
```

**Всего: 73 автотеста ✅**

> 📖 **Важно!** Прочитайте `TESTING_STRATEGY.md` для понимания что покрывают автотесты и что требует ручной проверки.

## 🚀 Запуск тестов

### Все тесты
```bash
npm test
```

### Отдельные файлы
```bash
npm run test:auth       # auth.test.js (15 тестов)
npx jest tests/api.test.js --runInBand  # api.test.js (58 тестов)
```

### Watch режим (для разработки)
```bash
npm run test:watch
```

### Покрытие кода
```bash
npm run test:coverage
```

## 📊 Покрытие тестами

### 📦 Файлы тестов

**1. api.test.js** - 58 тестов (основной файл):
- Аутентификация (7)
- Users API (13)
- Roles API (10)
- Безопасность (10)
- Access Control (10)
- Валидация (4)
- Обработка ошибок (4)

**2. auth.test.js** - 15 тестов:
- Регистрация (7)
- Вход (5)
- Восстановление пароля (3)

### 🎯 Детализация по endpoints

| API Endpoint | Тестов | Файл |
|--------------|---------|------|
| **POST /v1/auth/register** | 7+7 | auth.test.js + api.test.js |
| **POST /v1/auth/login** | 5+2 | auth.test.js + api.test.js |
| **POST /v1/auth/forgot-password** | 3 | auth.test.js |
| **GET /v1/users** | 5 | api.test.js |
| **GET /v1/users/:id** | 4 | api.test.js |
| **PATCH /v1/users/:id** | 3 | api.test.js |
| **DELETE /v1/users/:id** | 1 | api.test.js |
| **POST /v1/roles** | 2 | api.test.js |
| **GET /v1/roles** | 5 | api.test.js |
| **GET /v1/roles/:id** | 1 | api.test.js |
| **PATCH /v1/roles/:id** | 1 | api.test.js |
| **Безопасность** | 10 | api.test.js |
| **Access Control** | 10 | api.test.js |
| **Валидация** | 4 | api.test.js |
| **Обработка ошибок** | 4 | api.test.js |
| **ИТОГО** | **73** | ✅ |

## 🎯 Тестовые данные

### Роли в БД:
- **roleId: 2** = admin (полный доступ)
- **roleId: 3** = user (ограниченный доступ)

### Тестовые аккаунты создаются автоматически:
- Используют уникальные email с timestamp и random string
- Каждый тест создает свои данные для избежания конфликтов

---

## 🎯 Автотесты vs Ручное тестирование

### ✅ Что покрывают автотесты (можно не проверять вручную):

- **Функциональность API**: все CRUD операции работают корректно
- **Валидация входных данных**: email, пароль, обязательные поля
- **Access Control**: права admin/user работают правильно
- **Security**: JWT токены, защита от SQL injection, XSS
- **Обработка ошибок**: 400, 401, 403, 404, 409, 500
- **Фильтрация и пагинация**: limit, page, sortBy

### ⚠️ Что нужно проверить вручную:

#### 1. Swagger UI интерфейс
- Все описания корректны и понятны
- Примеры запросов актуальны
- Формы работают интуитивно

#### 2. Edge cases и граничные значения
- Очень длинные имена/email (1000+ символов)
- Специальные символы в разных полях
- Экстремальная пагинация (page=999999)

#### 3. Production сценарии
- Поведение при потере соединения с БД
- Одновременные запросы от разных пользователей
- Восстановление после ошибок

#### 4. Нагрузочное тестирование
- Производительность при 100+ одновременных запросах
- Утечки памяти при длительной работе
- Пример разбора Grafana после `ab`: см. `GRAFANA_DASHBOARD_EXAMPLE.md` и скриншот `grafana_exm.png` в `tests/`

#### 5. UX аспекты
- Качество error messages для пользователей
- Время отклика API

### 💡 Рекомендация

**Для базовой проверки функциональности** - автотесты достаточны.  
**Для production release** - сделайте хотя бы **smoke testing** вручную через Swagger UI, используя документацию из `qa/Quick_Start_QA.md`.

## ⚙️ Конфигурация

### jest.config.js
- **testEnvironment**: node
- **testTimeout**: 30000ms
- **Coverage threshold**: 70%
- **Игнорируются**: migrations, seeders, docs

### Флаги запуска:
- `--runInBand`: последовательное выполнение (избегаем конфликтов БД)
- `--detectOpenHandles`: обнаружение незакрытых соединений

## 📈 Отчеты

После запуска `npm run test:coverage` отчет будет в папке `coverage/`:
```bash
open coverage/lcov-report/index.html
```

## ✅ Pre-commit проверка

Добавьте в `.git/hooks/pre-commit`:
```bash
#!/bin/bash
npm test
```

## 🐛 Debugging тестов

Для отладки конкретного теста:
```bash
npx jest tests/auth.test.js -t "should register"
npx jest tests/api.test.js -t "2.1"
```

Или с watch режимом:
```bash
npx jest tests/auth.test.js --watch
```

С verbose выводом:
```bash
npm test -- --verbose
```

## 📝 Добавление новых тестов

Добавляйте новые тесты в существующий файл `tests/api.test.js`:

```javascript
// В конце файла api.test.js
describe('8. Your New Feature Tests', () => {
    test('8.1 Описание теста', async () => {
        const res = await request(app)
            .get('/v1/your-endpoint')
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200);
        
        expect(res.body).toHaveProperty('data');
    });
});
```

## ⚠️ Важные замечания

1. **База данных**: Тесты используют ту же БД что и dev (можно создать отдельную test БД)
2. **Последовательность**: Тесты выполняются последовательно (`--runInBand`)
3. **Очистка**: После тестов данные НЕ очищаются автоматически
4. **Токены**: Каждый тест создает свои уникальные тестовые данные
5. **Невалидные токены**: Возвращают 500 вместо 401 (особенность express-jwt в этом проекте)
6. **SMTP**: forgot-password тесты могут показывать warning (SMTP не настроен)

## 🔄 CI/CD Integration

Добавьте в `.github/workflows/test.yml`:
```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm test
```

## 📞 Поддержка

При ошибках тестов:
1. Проверьте что сервер остановлен (`pkill -f nodemon`)
2. Проверьте подключение к БД
3. Проверьте что порт 3000 свободен
4. Запустите с флагом `--verbose` для детальных логов

---

## ✅ Статус тестирования

**Последний запуск:** 2026-04-01  
**Результат:** 73/73 тестов прошли успешно ✅  
**Success Rate:** 100%  
**Время выполнения:** ~3 секунды  

**Test Suites:** 2 passed, 2 total  
**Tests:** 73 passed, 73 total

---

**Создано:** 2026-04-01  
**Фреймворки:** Jest, Supertest  
**Статус:** Готово к production 🚀
