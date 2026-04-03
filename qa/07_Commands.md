# Команды для запуска и управления проектом

## Содержание

- [Первоначальная настройка](#первоначальная-настройка)
- [Запуск приложения](#запуск-приложения)
- [Database команды](#database-команды)
- [Линтинг и форматирование](#линтинг-и-форматирование)
- [Testing команды](#testing-команды)
- [Docker команды](#docker-команды)
- [Production deployment](#production-deployment)
- [Troubleshooting](#troubleshooting)

---

## Первоначальная настройка

### 1. Клонирование репозитория

```bash
# Клонировать проект
git clone <repository_url>

# Перейти в директорию
cd node-api-postgres
```

---

### 2. Установка зависимостей

```bash
# Установка через Yarn (рекомендуется)
yarn install

# Или через npm
npm install
```

**Проверка установки**:
```bash
# Проверить версию Node.js (должна быть >= 12.0.0)
node --version

# Проверить установленные пакеты
yarn list --depth=0
# или
npm list --depth=0
```

---

### 3. Настройка переменных окружения

```bash
# Создать .env файл из шаблона
cp .env.example .env

# Отредактировать .env файл
nano .env
# или
vim .env
# или любой текстовый редактор
```

**Обязательные переменные для настройки**:
```env
NODE_ENV=development

PORT=3000

JWT_SECRET=your-super-secret-key-change-this-in-production
JWT_ACCESS_EXPIRATION_MINUTES=30
JWT_REFRESH_EXPIRATION_DAYS=30

COOKIE_EXPIRATION_HOURS=24

# PostgreSQL настройки
SQL_USERNAME=your_postgres_username
SQL_HOST=127.0.0.1
SQL_DATABASE_NAME=your_database_name
SQL_PASSWORD=your_postgres_password

# SMTP настройки (опционально, для forgot-password)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-app-password
EMAIL_FROM=noreply@yourapp.com
```

**Генерация безопасного JWT_SECRET**:
```bash
# Метод 1: с использованием Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Метод 2: с использованием openssl
openssl rand -hex 32

# Метод 3: с использованием /dev/urandom
cat /dev/urandom | LC_ALL=C tr -dc 'a-zA-Z0-9' | fold -w 64 | head -n 1
```

---

### 4. Настройка PostgreSQL

#### 4.1 Установка PostgreSQL (если еще не установлен)

**Ubuntu/Debian**:
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
```

**macOS**:
```bash
brew install postgresql
brew services start postgresql
```

**Проверка установки**:
```bash
psql --version
```

---

#### 4.2 Создание базы данных

```bash
# Войти в PostgreSQL как postgres user
sudo -u postgres psql

# Или (в зависимости от настройки)
psql -U postgres
```

**В PostgreSQL CLI**:
```sql
-- Создать database
CREATE DATABASE your_database_name;

-- Создать пользователя (если нужно)
CREATE USER your_username WITH PASSWORD 'your_password';

-- Дать права
GRANT ALL PRIVILEGES ON DATABASE your_database_name TO your_username;

-- Выйти
\q
```

**Проверка подключения**:
```bash
psql -U your_username -d your_database_name -h 127.0.0.1
```

sudo -u postgres psql -d your_database_name
Затем в psql консоли:
ALTER SCHEMA public OWNER TO your_username;
GRANT ALL ON SCHEMA public TO your_username;
\q

---

### 5. Выполнение миграций БД

```bash
# Метод 1: Через npx (рекомендуется)
npx sequelize-cli db:migrate

# Метод 2: Через установленный глобально sequelize-cli
sequelize db:migrate

# Метод 3: Прямой путь к binary
node_modules/.bin/sequelize db:migrate
```

**Проверка успешного выполнения**:
```bash
# Подключиться к БД
psql -U your_username -d your_database_name

# Проверить созданные таблицы
\dt

# Должны увидеть:
# - user
# - role
# - SequelizeMeta (служебная таблица миграций)
```

---

### 6. (Опционально) Загрузка тестовых данных

```bash
# Выполнить все seeders
npx sequelize-cli db:seed:all

# Выполнить конкретный seeder
npx sequelize-cli db:seed --seed 20210227143959-demo-role.js
```

**Загружаемые данные**:
- Роли: admin, user
- Демо пользователи

---

## Запуск приложения

### Development режим (с auto-reload)

```bash
# Запуск с nodemon (рекомендуется для разработки)
npm run dev
# или
yarn dev

# Приложение запустится на http://localhost:3000
```

**Что происходит**:
- Nodemon отслеживает изменения в файлах
- При изменении - автоматический restart
- Verbose logging
- Stack traces в error responses

**Проверка запуска**:
```bash
# В другом терминале
curl http://localhost:3000/v1/docs
# Должен вернуть Swagger UI HTML
```
Готовые тестовые аккаунты:

👤 admin@example.com / password: admin123 (roleId: 2)
👤 test2@example.com / password: password123 (roleId: 3)
---

### Production режим

```bash
# Установить NODE_ENV
export NODE_ENV=production

# Или в .env файле:
# NODE_ENV=production

# Запустить приложение
node src/index.js
```

**Характеристики**:
- Минимальное логирование
- Нет stack traces в responses
- Rate limiting активен
- Оптимизированная производительность

---

### Использование PM2 (Process Manager для production)

#### Установка PM2

```bash
# Глобальная установка PM2
npm install -g pm2
```

#### Запуск через PM2

```bash
# Запустить приложение
pm2 start src/index.js --name "node-api-postgres"

# С переменными окружения
pm2 start src/index.js --name "node-api-postgres" --env production

# Или с ecosystem file
pm2 start ecosystem.config.js
```

#### PM2 команды управления

```bash
# Просмотр запущенных процессов
pm2 list

# Просмотр логов
pm2 logs node-api-postgres

# Просмотр логов в реальном времени
pm2 logs node-api-postgres --lines 100

# Остановка
pm2 stop node-api-postgres

# Перезапуск
pm2 restart node-api-postgres

# Удаление из PM2
pm2 delete node-api-postgres

# Автозапуск при перезагрузке системы
pm2 startup
pm2 save

# Monitoring
pm2 monit
```

#### Пример ecosystem.config.js

```javascript
module.exports = {
  apps: [{
    name: 'node-api-postgres',
    script: 'src/index.js',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: 'logs/error.log',
    out_file: 'logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
};
```

---

## Database команды

### Migrations (Миграции)

#### Создание новой миграции

```bash
# Создать новую миграцию
npx sequelize-cli migration:generate --name add-column-to-user

# Файл будет создан в src/db/migrations/
# Пример: 1234567890123-add-column-to-user.js
```

#### Выполнение миграций

```bash
# Выполнить все pending миграции
npx sequelize-cli db:migrate

# Проверить статус миграций
npx sequelize-cli db:migrate:status
```

#### Откат миграций

```bash
# Откатить последнюю миграцию
npx sequelize-cli db:migrate:undo

# Откатить до конкретной миграции
npx sequelize-cli db:migrate:undo:all --to XXXXXXXXXXXXXX-create-user.js

# Откатить ВСЕ миграции (осторожно!)
npx sequelize-cli db:migrate:undo:all
```

---

### Seeders (Тестовые данные)

#### Создание нового seeder

```bash
# Создать seeder файл
npx sequelize-cli seed:generate --name demo-users

# Файл будет создан в src/db/seeders/
```

#### Выполнение seeders

```bash
# Выполнить все seeders
npx sequelize-cli db:seed:all

# Выполнить конкретный seeder
npx sequelize-cli db:seed --seed 20210227143959-demo-role.js
```

#### Откат seeders

```bash
# Откатить последний seeder
npx sequelize-cli db:seed:undo

# Откатить конкретный seeder
npx sequelize-cli db:seed:undo --seed 20210227143959-demo-role.js

# Откатить все seeders
npx sequelize-cli db:seed:undo:all
```

---

### Database operations

#### Подключение к БД

```bash
# Подключиться к PostgreSQL
psql -U your_username -d your_database_name -h 127.0.0.1

# Или если local socket connection
psql -U your_username -d your_database_name
```

#### Полезные SQL команды

```sql
-- Посмотреть все таблицы
\dt

-- Описание таблицы
\d user
\d role

-- Посмотреть все БД
\l

-- Переключиться на другую БД
\c database_name

-- Посмотреть активные подключения
SELECT * FROM pg_stat_activity;

-- Количество пользователей
SELECT COUNT(*) FROM "user";

-- Все роли
SELECT * FROM role;

-- Пользователи по ролям
SELECT u.id, u.name, u.email, r.name as role_name 
FROM "user" u 
JOIN role r ON u.role_id = r.id;

-- Выйти
\q
```

#### Backup и Restore

```bash
# Создать backup
pg_dump -U your_username -d your_database_name -F c -f backup_$(date +%Y%m%d_%H%M%S).dump

# Или в SQL формате
pg_dump -U your_username -d your_database_name > backup.sql

# Restore от backup
pg_restore -U your_username -d your_database_name backup.dump

# Или из SQL
psql -U your_username -d your_database_name < backup.sql
```

#### Очистка БД (для тестирования)

```bash
# Удалить все данные, оставить структуру
psql -U your_username -d your_database_name -c "TRUNCATE TABLE \"user\", role RESTART IDENTITY CASCADE;"

# Или откатить все и заново
npx sequelize-cli db:migrate:undo:all
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
```

---

## Линтинг и форматирование

### ESLint

```bash
# Проверка кода на ошибки
npm run lint
# или
yarn lint

# Автоматическое исправление ошибок
npm run lint:fix
# или
yarn lint:fix

# Проверка конкретного файла
npx eslint src/controllers/user.controller.js

# Проверка с подробным выводом
npx eslint src/ --format=stylish
```

---

### Prettier

```bash
# Проверка форматирования
npm run prettier
# или
yarn prettier

# Автоматическое форматирование
npm run prettier:fix
# или
yarn prettier:fix

# Форматирование конкретного файла
npx prettier --write src/app.js

# Проверка без изменений
npx prettier --check "**/*.js"
```

---

### Проверка перед коммитом

```bash
# Запустить все проверки
npm run lint && npm run prettier

# Или создать pre-commit hook
# В .git/hooks/pre-commit:
#!/bin/bash
npm run lint || exit 1
npm run prettier || exit 1
```

---

## Testing команды

### Текущий статус тестов

```bash
# В package.json определен:
npm test

# Но вернет ошибку, так как тесты не реализованы:
# "Error: no test specified"
```

---

### Когда тесты будут реализованы (рекомендации)

#### Установка testing фреймворка

```bash
# Установить Jest и Supertest
npm install --save-dev jest supertest

# Или
yarn add --dev jest supertest
```

#### Обновить package.json

```json
{
  "scripts": {
    "test": "jest --forceExit --detectOpenHandles",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:integration": "jest --testPathPattern=integration"
  }
}
```

#### Команды тестирования

```bash
# Запустить все тесты
npm test

# Запустить в watch mode (для разработки)
npm run test:watch

# Запустить с coverage report
npm run test:coverage

# Запустить конкретный test file
npm test -- auth.test.js

# Запустить тесты по pattern
npm test -- --testNamePattern="authentication"

# Verbose output
npm test -- --verbose
```

---

### Manual API Testing (текущий подход)

#### Используя cURL

```bash
# Register
curl -X POST http://localhost:3000/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "Password123",
    "roleId": 2
  }'

# Login
curl -X POST http://localhost:3000/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Password123"
  }'

# Get users (с токеном)
curl -X GET http://localhost:3000/v1/users \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN_HERE"

# Update user
curl -X PATCH http://localhost:3000/v1/users/5 \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Updated Name"}'

# Delete user
curl -X DELETE http://localhost:3000/v1/users/5 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Используя HTTPie (более читаемый)

```bash
# Установка HTTPie
pip install httpie
# или
brew install httpie

# Register
http POST localhost:3000/v1/auth/register \
  name="Test User" \
  email="test@example.com" \
  password="Password123" \
  roleId:=2

# Login
http POST localhost:3000/v1/auth/login \
  email="test@example.com" \
  password="Password123"

# Get users (с токеном)
http GET localhost:3000/v1/users \
  "Authorization: Bearer YOUR_TOKEN"

# Pretty print JSON
http GET localhost:3000/v1/users \
  "Authorization: Bearer YOUR_TOKEN" \
  | jq .
```

---

## Docker команды

### Примечание
В текущей версии проекта Docker не настроен. Ниже приведены рекомендуемые команды для будущего Docker setup.

### Когда Docker будет добавлен

#### Создать Dockerfile

```dockerfile
FROM node:14-alpine

WORKDIR /app

COPY package*.json ./
COPY yarn.lock ./

RUN yarn install --production

COPY . .

EXPOSE 3000

CMD ["node", "src/index.js"]
```

#### Создать docker-compose.yml

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:13
    environment:
      POSTGRES_USER: nana
      POSTGRES_PASSWORD: nana
      POSTGRES_DB: postgres
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - SQL_HOST=postgres
    depends_on:
      - postgres
    volumes:
      - .:/app
      - /app/node_modules

volumes:
  postgres_data:
```

#### Docker команды

```bash
# Собрать images
docker-compose build

# Запустить все сервисы
docker-compose up

# Запустить в фоне (detached mode)
docker-compose up -d

# Просмотр логов
docker-compose logs -f

# Логи конкретного сервиса
docker-compose logs -f api

# Остановить все сервисы
docker-compose down

# Остановить и удалить volumes (очистить БД)
docker-compose down -v

# Перезапустить конкретный сервис
docker-compose restart api

# Выполнить команду в контейнере
docker-compose exec api sh

# Выполнить миграции в контейнере
docker-compose exec api npx sequelize-cli db:migrate

# Проверить запущенные контейнеры
docker-compose ps

# Просмотр ресурсов
docker stats
```

---

## Production Deployment

### Pre-deployment checklist

```bash
# 1. Обновить код
git pull origin main

# 2. Установить dependencies
yarn install --production

# 3. Проверить .env
cat .env | grep -v PASSWORD

# 4. Выполнить миграции
npx sequelize-cli db:migrate

# 5. Проверить lint
npm run lint

# 6. Restart приложения
pm2 restart node-api-postgres

# 7. Проверить логи
pm2 logs node-api-postgres --lines 50

# 8. Health check
curl http://localhost:3000/v1/docs
```

---

### Deployment с zero-downtime (Blue-Green)

```bash
# 1. Запустить новую версию на другом порту
PORT=3001 pm2 start src/index.js --name "node-api-postgres-new"

# 2. Smoke test новой версии
curl http://localhost:3001/v1/docs

# 3. Переключить nginx/load balancer на новый порт

# 4. Остановить старую версию
pm2 stop node-api-postgres

# 5. Переименовать
pm2 delete node-api-postgres
pm2 restart node-api-postgres-new --name node-api-postgres
```

---

## Monitoring и Debugging

### Просмотр логов

```bash
# Логи приложения (если используется PM2)
pm2 logs node-api-postgres

# Только errors
pm2 logs node-api-postgres --err

# Последние 100 строк
pm2 logs node-api-postgres --lines 100

# Winston logs (если настроена запись в файлы)
tail -f logs/error.log
tail -f logs/combined.log
```

---

### Debugging

```bash
# Запуск с Node.js debugger
node --inspect src/index.js

# Или в package.json добавить:
# "debug": "node --inspect src/index.js"

# Затем подключиться через Chrome DevTools:
# chrome://inspect
```

---

### Health Checks

```bash
# Проверка, что приложение отвечает
curl -I http://localhost:3000/v1/docs

# Проверка БД подключения (требует health endpoint)
curl http://localhost:3000/health

# Проверка с timeout
curl --max-time 5 http://localhost:3000/v1/docs
```

---

### Performance profiling

```bash
# Используя clinic.js
npm install -g clinic

# Doctor (общий анализ)
clinic doctor -- node src/index.js

# Bubbleprof (async operations)
clinic bubbleprof -- node src/index.js

# Flame (CPU profiling)
clinic flame -- node src/index.js
```

---

## Troubleshooting

### Проблема: Приложение не запускается

```bash
# Проверить Node.js версию
node --version
# Должна быть >= 12.0.0

# Проверить наличие node_modules
ls -la node_modules/

# Переустановить dependencies
rm -rf node_modules package-lock.json yarn.lock
yarn install

# Проверить .env файл
cat .env

# Проверить синтаксис
node -c src/index.js
```

---

### Проблема: Не могу подключиться к PostgreSQL

```bash
# Проверить, запущен ли PostgreSQL
sudo systemctl status postgresql
# или
ps aux | grep postgres

# Запустить PostgreSQL
sudo systemctl start postgresql

# Проверить подключение
psql -U your_username -d your_database_name -h 127.0.0.1

# Проверить credentials в .env
cat .env | grep SQL_

# Проверить PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-13-main.log

# Проверить порт
netstat -an | grep 5432
```

---

### Проблема: Миграции не выполняются

```bash
# Проверить конфигурацию БД
cat src/db/config/database.js

# Проверить наличие таблицы SequelizeMeta
psql -U your_username -d your_database_name -c "\dt"

# Проверить статус миграций
npx sequelize-cli db:migrate:status

# Откатить и заново
npx sequelize-cli db:migrate:undo:all
npx sequelize-cli db:migrate

# Проверить логи ошибок
npx sequelize-cli db:migrate 2>&1 | tee migration.log
```

---

### Проблема: JWT токены не работают

```bash
# Проверить JWT_SECRET в .env
cat .env | grep JWT_SECRET

# Декодировать JWT токен (проверка payload)
# На jwt.io или:
node -e "console.log(JSON.parse(Buffer.from('YOUR_TOKEN_PAYLOAD_PART', 'base64').toString()))"

# Проверить expiration
# В decoded token смотреть поля: exp, iat

# Проверить, что токен передается корректно
# Header должен быть: Authorization: Bearer <token>
```

---

### Проблема: Rate limiting не работает

```bash
# Проверить NODE_ENV
echo $NODE_ENV
cat .env | grep NODE_ENV

# Rate limiting работает только в production
# Установить в .env:
NODE_ENV=production

# Перезапустить приложение
pm2 restart node-api-postgres
```

---

### Проблема: Email не отправляется

```bash
# Проверить SMTP настройки
cat .env | grep SMTP

# Тест SMTP подключения (используя nodemailer)
node -e "
const nodemailer = require('nodemailer');
const transport = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  auth: { user: 'your@gmail.com', pass: 'your-password' }
});
transport.verify().then(() => console.log('SMTP OK')).catch(console.error);
"

# Проверить логи приложения
pm2 logs | grep -i email
```

---

### Проблема: Высокая память / CPU usage

```bash
# Мониторинг в реальном времени
pm2 monit

# Detailed metrics
pm2 show node-api-postgres

# System resources
top
htop

# Node.js memory usage
node --expose-gc --inspect src/index.js

# Heap snapshot
node --heapsnapshot-signal=SIGUSR2 src/index.js
```

---

## Утилиты и инструменты

### Package management

```bash
# Обновить dependencies
yarn upgrade

# Проверить устаревшие пакеты
yarn outdated
npm outdated

# Обновить конкретный пакет
yarn upgrade express

# Security audit
yarn audit
npm audit

# Автоисправление уязвимостей
yarn audit fix
npm audit fix
```

---

### Git операции

```bash
# Проверка статуса
git status

# Посмотреть изменения
git diff

# Посмотреть uncommitted changes
git diff HEAD

# Commit changes
git add .
git commit -m "Your commit message"

# Push to remote
git push origin main

# Pull latest changes
git pull origin main

# Создать новую ветку для feature
git checkout -b feature/new-feature

# История коммитов
git log --oneline --graph --all
```

---

## Environment Management

### Переключение между environments

```bash
# Development
export NODE_ENV=development
npm run dev

# Production
export NODE_ENV=production
node src/index.js

# Или использовать разные .env файлы
cp .env.development .env
# или
cp .env.production .env
```

---

### Управление несколькими environments

```bash
# .env.development
# .env.staging
# .env.production

# Использование с dotenv
node -r dotenv/config src/index.js dotenv_config_path=.env.staging
```

---

## CI/CD команды (для будущего)

### GitHub Actions / GitLab CI примеры

```yaml
# .github/workflows/test.yml
name: Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:13
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '14'
      
      - run: yarn install
      - run: yarn lint
      - run: yarn test
```

---

## Quick Reference (Шпаргалка)

### Основные команды

| Команда | Описание |
|---------|----------|
| `yarn install` | Установить dependencies |
| `yarn dev` | Запустить в dev mode |
| `node src/index.js` | Запустить в production |
| `yarn lint` | Проверить код |
| `yarn lint:fix` | Исправить lint ошибки |
| `npx sequelize-cli db:migrate` | Выполнить миграции |
| `npx sequelize-cli db:seed:all` | Загрузить тестовые данные |
| `pm2 start src/index.js` | Запустить через PM2 |
| `pm2 logs` | Просмотр логов |
| `pm2 restart all` | Перезапустить |

### Database команды

| Команда | Описание |
|---------|----------|
| `psql -U user -d dbname` | Подключиться к БД |
| `\dt` | Показать таблицы |
| `\d tablename` | Описание таблицы |
| `SELECT * FROM "user";` | Все пользователи |
| `pg_dump -d dbname > backup.sql` | Backup БД |

### Testing команды

| Команда | Описание |
|---------|----------|
| `curl -X POST http://localhost:3000/v1/auth/login -d '...'` | Manual API test |
| `http POST localhost:3000/v1/auth/login email=... password=...` | HTTPie test |
| Swagger UI: `http://localhost:3000/v1/docs` | Interactive testing |

---

## Постоянные проверки (Checklist)

### Daily
- [ ] `git pull` - обновить код
- [ ] `yarn install` - обновить dependencies (если нужно)
- [ ] `npx sequelize-cli db:migrate` - новые миграции
- [ ] `yarn dev` - запустить приложение
- [ ] Проверить `http://localhost:3000/v1/docs`

### Before Commit
- [ ] `yarn lint` - нет lint ошибок
- [ ] `yarn prettier` - код отформатирован
- [ ] Manual testing измененных endpoints
- [ ] Update Swagger docs если API изменилось

### Before Production Deploy
- [ ] `yarn lint` - passed
- [ ] `yarn test` - passed (когда будет реализовано)
- [ ] Smoke test в staging
- [ ] Backup БД
- [ ] `npx sequelize-cli db:migrate` на production БД
- [ ] Update environment variables
- [ ] `pm2 restart` с нулевым downtime
- [ ] Smoke test в production

---

**Версия документа**: 1.0  
**Последнее обновление**: 31 марта 2026  
**Автор**: QA Team
