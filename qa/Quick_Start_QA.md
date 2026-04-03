# Быстрый старт для QA - Чеклист

## 🚀 Быстрая настройка (5 минут)

### 1. Установка проекта

```bash
# Клонировать и установить
cd node-api-postgres
yarn install

# Настроить .env
cp .env.example .env
nano .env  # Настроить SQL_USERNAME, SQL_PASSWORD, JWT_SECRET
```

### 2. Настройка БД

```bash
# Создать БД
sudo -u postgres psql -c "CREATE DATABASE your_db_name;"

# Выполнить миграции
npx sequelize-cli db:migrate

# Загрузить тестовые данные
npx sequelize-cli db:seed:all
```

### 3. Запуск

```bash
# Запустить приложение
yarn dev

# Проверить Swagger
curl http://localhost:3000/v1/docs
```

✅ **Готово!** Можно начинать тестирование.

---

## 📋 Daily Testing Checklist

### Утром (перед началом тестирования)

- [ ] Pull latest code: `git pull`
- [ ] Install new dependencies: `yarn install`
- [ ] Run migrations: `npx sequelize-cli db:migrate`
- [ ] Start application: `yarn dev`
- [ ] Check Swagger UI: http://localhost:3000/v1/docs
- [ ] Verify database connection: проверить логи запуска

### Smoke Test (5 минут)

- [ ] GET `/v1/docs` - Swagger загружается
- [ ] POST `/v1/auth/register` - регистрация работает
- [ ] POST `/v1/auth/login` - логин работает
- [ ] GET `/v1/users` с admin токеном - список возвращается

### После тестирования

- [ ] Записать результаты в Test_Tracking.csv
- [ ] Создать Bug Reports для найденных багов
- [ ] Update test documentation если нужно
- [ ] Commit changes: `git add . && git commit -m "Test results"`

---

## 🎯 Приоритетные тесты (первый день)

### P0 - Критические (ОБЯЗАТЕЛЬНЫ)

**Authentication** (30 мин):
- [ ] TC-AUTH-001: Регистрация
- [ ] TC-AUTH-002: Дубликат email
- [ ] TC-AUTH-004: Слабый пароль
- [ ] TC-AUTH-005: Успешный логин
- [ ] TC-AUTH-006: Неверный пароль
- [ ] TC-AUTH-007: Несуществующий email
- [ ] TC-AUTH-008: Rate limiting

**Users** (30 мин):
- [ ] TC-USER-001: Get all (ADMIN)
- [ ] TC-USER-002: Get all (USER) - должен fail
- [ ] TC-USER-003: Get own data
- [ ] TC-USER-004: Get other's data - должен fail
- [ ] TC-USER-005: Update own data
- [ ] TC-USER-006: Duplicate email
- [ ] TC-USER-007: Delete user (ADMIN)

**JWT & Security** (20 мин):
- [ ] TC-JWT-001: Без токена
- [ ] TC-JWT-002: Невалидный токен
- [ ] TC-JWT-003: Истекший токен
- [ ] TC-SEC-001: SQL Injection
- [ ] TC-SEC-002: XSS
- [ ] TC-SEC-003: JWT manipulation

**Roles** (15 мин):
- [ ] TC-ROLE-002: USER не может создать роль
- [ ] TC-ROLE-004: CASCADE delete проверка

**Database** (10 мин):
- [ ] TC-DB-001: Подключение
- [ ] TC-ERR-003: Error messages в production

**Итого**: ~105 минут (1 час 45 минут)

---

## 📊 Критерии Pass/Fail

### PASS если:
✅ Все P0 тесты пройдены  
✅ 0 critical bugs  
✅ 0 high bugs (или approved to defer)  
✅ Security tests пройдены  

### FAIL если:
❌ Хотя бы 1 P0 тест failed  
❌ Есть open critical bugs  
❌ Security vulnerabilities найдены  

---

## 🔥 Быстрые команды

### Тестирование с cURL

```bash
# Login и сохранить токен
TOKEN=$(curl -s -X POST http://localhost:3000/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"Admin123"}' \
  | jq -r '.tokens.access.token')

# Использовать токен
curl -X GET http://localhost:3000/v1/users \
  -H "Authorization: Bearer $TOKEN"

# Register
curl -X POST http://localhost:3000/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@test.com","password":"Password123","roleId":2}'
```

### С HTTPie (проще)

```bash
# Login
http POST :3000/v1/auth/login email=admin@test.com password=Admin123

# Save token to variable
TOKEN=$(http POST :3000/v1/auth/login email=admin@test.com password=Admin123 | jq -r '.tokens.access.token')

# Get users
http GET :3000/v1/users "Authorization: Bearer $TOKEN"
```

---

## 🐛 Быстрая регистрация бага

```bash
# Шаблон для быстрой записи
echo "BUG-XXX: [Title]
Severity: Critical/High/Medium/Low
Module: Auth/Users/Roles
Status: Open
Found in: TC-XXX-XXX

Description: [Краткое описание]

Steps:
1. [Step 1]
2. [Step 2]

Expected: [Ожидается]
Actual: [Происходит]
" >> bugs_found.txt
```

---

## 📈 Метрики для отслеживания

### Ежедневные метрики

| Метрика | Сегодня | Вчера | Тренд |
|---------|---------|-------|-------|
| Тестов выполнено | ___ | ___ | ↑↓→ |
| Тестов пройдено | ___ | ___ | ↑↓→ |
| Багов найдено | ___ | ___ | ↑↓→ |
| Багов исправлено | ___ | ___ | ↑↓→ |
| Critical bugs открыто | ___ | ___ | ↑↓→ |

---

## 🎲 Exploratory Testing Ideas (когда есть свободное время)

### Session 1: "Break the Auth" (60 мин)
- Попробовать все возможные способы обойти authentication
- SQL injection vectors
- Token manipulation
- Timing attacks

### Session 2: "Edge Cases Hunt" (60 мин)
- Очень длинные строки
- Unicode символы везде
- Negative numbers
- Null/undefined values
- Empty arrays/objects

### Session 3: "Performance Breaking Point" (60 мин)
- Постепенно увеличивать concurrent requests
- Найти точку, где система начинает падать
- Попробовать исчерпать connection pool

---

## 🔍 Что проверять в каждом запросе

### Базовые проверки (для каждого test case)

**Response**:
- [ ] Status code правильный
- [ ] Content-Type: application/json
- [ ] Response structure соответствует спецификации
- [ ] No password в response (если user/auth endpoint)
- [ ] Timestamps в правильном формате
- [ ] Error messages информативны (но не слишком)

**Database**:
- [ ] Данные сохранены/обновлены корректно
- [ ] Timestamps обновлены (modified_date_time)
- [ ] No orphaned records
- [ ] Foreign keys корректны

**Logs**:
- [ ] Request залогирован (Morgan)
- [ ] Errors залогированы (Winston)
- [ ] No passwords в логах
- [ ] No stack traces в production

**Security**:
- [ ] Authorization проверена
- [ ] JWT token валиден
- [ ] RBAC применен
- [ ] Input sanitized

---

## 💡 Tips для эффективного тестирования

### 1. Используйте Postman Collections
- Импортируйте `Postman_Collection.json`
- Настройте environment variables
- Запускайте всю коллекцию за раз: Run Collection

### 2. Автоматизируйте повторяющиеся задачи

```bash
# Скрипт для быстрого reset тестовых данных
cat > reset_test_data.sh << 'EOF'
#!/bin/bash
echo "Resetting test data..."
npx sequelize-cli db:seed:undo:all
npx sequelize-cli db:seed:all
echo "Done!"
EOF

chmod +x reset_test_data.sh
./reset_test_data.sh
```

### 3. Сохраняйте часто используемые tokens

```bash
# В отдельном файле tokens.txt
ADMIN_TOKEN=eyJhbGc...
USER_TOKEN=eyJhbGc...
```

### 4. Используйте jq для парсинга JSON

```bash
# Красивый вывод
curl http://localhost:3000/v1/users -H "Authorization: Bearer $TOKEN" | jq .

# Извлечь конкретное поле
curl ... | jq '.users[0].email'

# Посчитать количество
curl ... | jq '.users | length'
```

---

## ⚡ Shortcuts

### Postman
- `Ctrl+N` - новый request
- `Ctrl+E` - environment manager
- `Ctrl+Enter` - отправить request
- `Ctrl+S` - сохранить

### cURL shortcuts
```bash
# Alias для быстроты
alias api='curl -s http://localhost:3000'
alias apij='curl -s -H "Content-Type: application/json"'

# Использование
api /v1/docs
apij -X POST /v1/auth/login -d '{"email":"...","password":"..."}'
```

---

## 📞 Эскалация

### Когда эскалировать

**Немедленно** (Critical):
- [ ] Приложение не запускается
- [ ] Database unavailable
- [ ] Security breach обнаружен
- [ ] Data loss произошла

**В течение часа** (High):
- [ ] Блокирующий баг найден
- [ ] Множественные high severity bugs
- [ ] Testing environment down

**Daily standup** (Medium/Low):
- [ ] Medium/Low bugs
- [ ] Вопросы по requirements
- [ ] Need clarification

### Контакты

- QA Lead: [имя] - [контакт]
- Engineering Manager: [имя] - [контакт]
- DevOps: [имя] - [контакт]

---

## 📚 Полезные ссылки

- [Full Documentation](./README.md)
- [Test Plan](./02_Test_Plan.md)
- [Test Cases](./03_Test_Cases.md)
- [Test Scenarios](./04_Test_Scenarios.md)
- [Failure Points](./06_Failure_Points.md)
- [Commands Reference](./07_Commands.md)

**External**:
- [Swagger UI](http://localhost:3000/v1/docs)
- [Sequelize Docs](https://sequelize.org/)
- [Express Docs](https://expressjs.com/)

---

## ✅ Pre-Release Checklist

### Mandatory для production release

**Функциональность**:
- [ ] Все P0 тесты passed (100%)
- [ ] Минимум 95% P1 тестов passed
- [ ] Все E2E сценарии passed
- [ ] Regression suite passed

**Безопасность**:
- [ ] Security scan passed
- [ ] 0 critical vulnerabilities
- [ ] 0 high vulnerabilities (или approved)
- [ ] npm audit passed

**Performance**:
- [ ] Load testing passed
- [ ] Response time < 500ms (95p)
- [ ] Error rate < 1%

**Documentation**:
- [ ] Swagger UI актуален
- [ ] README обновлен
- [ ] CHANGELOG обновлен

**Database**:
- [ ] Migrations tested
- [ ] Backup создан
- [ ] Rollback plan готов

**Deployment**:
- [ ] Staging smoke tests passed
- [ ] Environment variables verified
- [ ] Monitoring configured
- [ ] Alerts setup

---

**Версия**: 1.0  
**Последнее обновление**: 31 марта 2026  
**Print this page для daily reference!**
