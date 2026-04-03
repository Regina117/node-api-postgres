# Точки отказа (Failure Points)

## Введение

Данный документ идентифицирует критические точки отказа в системе Node API PostgreSQL, анализирует риски и предоставляет рекомендации по их митигации.

---

## 1. КРИТИЧЕСКИЕ точки отказа (Critical Severity)

### FP-CRIT-001: PostgreSQL недоступен при запуске приложения

**Описание проблемы**:
- При запуске приложения выполняется `models.sequelize.sync()`
- Если PostgreSQL недоступен, приложение может упасть или зависнуть

**Проявление**:
```javascript
// src/index.js:8
models.sequelize.sync();
```

**Последствия**:
- ❌ Приложение не запустится
- ❌ Процесс может упасть с unhandled rejection
- ❌ Сервис недоступен

**Вероятность**: СРЕДНЯЯ (сетевые проблемы, БД перегружена, неверные credentials)

**Влияние**: КРИТИЧЕСКОЕ (полный отказ сервиса)

**Рекомендации по митигации**:
1. Добавить retry logic с exponential backoff
```javascript
const connectWithRetry = async (maxRetries = 5) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await models.sequelize.sync();
      logger.info('Database connected');
      return;
    } catch (error) {
      logger.error(`DB connection failed (attempt ${i+1}/${maxRetries})`);
      await sleep(Math.pow(2, i) * 1000);
    }
  }
  throw new Error('Could not connect to database');
};
```

2. Добавить health check endpoint: `GET /health`
3. Graceful degradation (если возможно)
4. Monitoring и alerts для DB connectivity

**Тест-кейсы**: TC-DB-001, TC-DB-002, E2E-SCENARIO-010

---

### FP-CRIT-002: JWT_SECRET не установлен или скомпрометирован

**Описание проблемы**:
- JWT_SECRET обязательная переменная (Joi validation)
- Если не установлен - приложение не запустится
- Если скомпрометирован - вся система безопасности нарушена

**Проявление**:
```javascript
// src/config/config.js:14
JWT_SECRET: Joi.string().required().description('JWT secret key'),
```

**Последствия при отсутствии**:
- ❌ Config validation error при старте
- ❌ Приложение не запустится

**Последствия при компрометации**:
- ❌ Атакующий может создавать валидные токены
- ❌ Elevation of privilege (USER → ADMIN)
- ❌ Полный доступ к системе

**Вероятность**: 
- Отсутствие: НИЗКАЯ (проверяется при старте)
- Компрометация: НИЗКАЯ-СРЕДНЯЯ (зависит от security practices)

**Влияние**: КРИТИЧЕСКОЕ

**Рекомендации по митигации**:
1. Использовать strong, random secret (минимум 256 бит)
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

2. Хранить в secure environment (не в git!)
3. Rotation policy для production
4. Different secrets для разных environments
5. Secrets management service (Vault, AWS Secrets Manager)
6. Monitoring для подозрительных токенов

**Тест-кейсы**: TC-SEC-003

---

### FP-CRIT-003: Database migrations не выполнены

**Описание проблемы**:
- Если миграции не выполнены, таблицы не существуют
- Sequelize ошибки при первом обращении к БД
- Нет автоматического выполнения миграций при старте

**Проявление**:
- При первом запросе: `relation "user" does not exist`

**Последствия**:
- ❌ Все API endpoints возвращают 500
- ❌ Приложение нефункционально
- ❌ Плохой UX для новых deployments

**Вероятность**: СРЕДНЯЯ (человеческий фактор при deployment)

**Влияние**: КРИТИЧЕСКОЕ

**Рекомендации по митигации**:
1. Добавить автоматическую проверку таблиц при старте
2. Или автоматический запуск pending migrations:
```javascript
// src/index.js (добавить перед sync)
const { exec } = require('child_process');
exec('npx sequelize-cli db:migrate', (error, stdout, stderr) => {
  if (error) logger.error('Migration failed:', error);
  else logger.info('Migrations completed');
});
```

3. Deployment checklist с обязательным шагом migrations
4. CI/CD pipeline автоматически выполняет миграции
5. Health check проверяет наличие таблиц

**Тест-кейсы**: TC-DB-001

---

### FP-CRIT-004: Cascade DELETE роли удаляет всех пользователей

**Описание проблемы**:
- В модели role установлен `onDelete: 'CASCADE'`
- При удалении роли все пользователи с этой ролью могут быть удалены

**Проявление**:
```javascript
// src/db/models/role.model.js:40
role.hasMany(models.user, {
  foreignKey: 'id',  // Возможная ошибка: должно быть 'role_id'?
  onDelete: 'CASCADE',
});
```

**Последствия**:
- ❌ Непреднамеренная потеря данных пользователей
- ❌ Удаление роли "user" удалит всех обычных пользователей
- ❌ Невозможность восстановить данные

**Вероятность**: НИЗКАЯ-СРЕДНЯЯ (если ADMIN случайно удаляет роль)

**Влияние**: КРИТИЧЕСКОЕ (data loss)

**Рекомендации по митигации**:
1. **Вариант A**: Предотвращать удаление роли с пользователями
```javascript
// В role.service.js перед удалением
const userCount = await User.count({ where: { role_id: roleId } });
if (userCount > 0) {
  throw new ApiError(400, 'Cannot delete role with associated users');
}
```

2. **Вариант B**: Soft delete для ролей
3. **Вариант C**: Требовать reassign пользователей перед удалением роли
4. Добавить confirmation для удаления role
5. Audit logging для role deletions

**ВАЖНО**: Проверить association в role.model.js - foreignKey: 'id' выглядит неправильно!

**Тест-кейсы**: TC-ROLE-004

---

### FP-CRIT-005: SQL Injection уязвимость (если raw queries используются)

**Описание проблемы**:
- Sequelize ORM защищает от SQL injection через параметризованные запросы
- Но если где-то используются raw queries без параметризации - уязвимость

**Потенциальная проблема**:
```javascript
// НЕБЕЗОПАСНО (пример того, чего НЕ должно быть):
const users = await sequelize.query(
  `SELECT * FROM user WHERE email = '${req.body.email}'`
);
```

**Последствия**:
- ❌ Утечка данных
- ❌ Модификация БД
- ❌ Удаление данных
- ❌ Полная компрометация системы

**Вероятность**: НИЗКАЯ (используется Sequelize ORM)

**Влияние**: КРИТИЧЕСКОЕ

**Рекомендации по митигации**:
1. Code review для проверки raw queries
2. Static analysis tools (ESLint plugins)
3. Использовать только Sequelize methods
4. Если raw queries нужны - использовать replacements:
```javascript
// БЕЗОПАСНО:
sequelize.query(
  'SELECT * FROM user WHERE email = :email',
  { replacements: { email: req.body.email } }
);
```

5. Regular security audits

**Тест-кейсы**: TC-SEC-001

---

## 2. ВЫСОКИЕ точки отказа (High Severity)

### FP-HIGH-001: Connection Pool Exhaustion

**Описание проблемы**:
- Connection pool настроен с max=10 соединений
- При > 10 одновременных запросах новые запросы ждут
- При длительных запросах pool может быть исчерпан

**Проявление**:
```javascript
// src/config/config.js:88
pool: {
  max: 10,  // Может быть недостаточно под нагрузкой
  min: 0,
  idle: 10000,
}
```

**Последствия**:
- ⚠️ Увеличение response time
- ⚠️ Timeouts для новых запросов
- ⚠️ 500 errors для пользователей
- ⚠️ Отказ в обслуживании

**Вероятность**: СРЕДНЯЯ (при высокой нагрузке)

**Влияние**: ВЫСОКОЕ

**Рекомендации по митигации**:
1. Увеличить max pool size (тестировать оптимальное значение)
2. Оптимизировать медленные queries
3. Добавить connection timeout
4. Monitoring connection pool usage
5. Alerts когда pool usage > 80%
6. Query optimization (индексы, избегать N+1)
7. Connection pooling на уровне proxy (PgBouncer)

**Тест-кейсы**: TC-DB-003, E2E-SCENARIO-006

---

### FP-HIGH-002: Rate Limiter работает только в Production

**Описание проблемы**:
- Rate limiting применяется только когда `NODE_ENV=production`
- В development и staging нет защиты от brute force

**Проявление**:
```javascript
// src/app.js:55
if (config.env === 'production') {
  app.use('/v1/auth', authLimiter);
}
```

**Последствия**:
- ⚠️ Brute force атаки возможны в dev/staging
- ⚠️ Можно подобрать пароли без ограничений
- ⚠️ DDoS на auth endpoints

**Вероятность**: СРЕДНЯЯ (если staging публично доступен)

**Влияние**: ВЫСОКОЕ

**Рекомендации по митигации**:
1. Включить rate limiting для всех environments:
```javascript
// Всегда применять, но с разными лимитами
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.env === 'production' ? 20 : 100,
  skipSuccessfulRequests: true,
});
app.use('/v1/auth', authLimiter);
```

2. Использовать IP whitelist для internal testing
3. Basic auth для staging environment
4. Firewall rules для staging

**Тест-кейсы**: TC-AUTH-008, TC-SEC-004

---

### FP-HIGH-003: Password Reset Token не имеет proper invalidation

**Описание проблемы**:
- Reset password token создается с expiration 10 минут
- После использования токен должен стать недействительным
- Неясно, реализована ли invalidation после использования

**Проявление**:
```javascript
// src/controllers/auth.controller.js:41-45
const resetPassword = catchAsync(async (req, res) => {
  const { id } = await verifyToken(req.query.token);
  req.body.id = id;
  await userService.updateUser(req);
  res.send({ success: true });
});
```

**Последствия**:
- ⚠️ Token можно использовать многократно в течение 10 минут
- ⚠️ Атакующий может изменить пароль несколько раз
- ⚠️ Security vulnerability

**Вероятность**: СРЕДНЯЯ (если token leaked)

**Влияние**: ВЫСОКОЕ

**Рекомендации по митигации**:
1. Создать таблицу `password_reset_tokens` в БД
2. При создании токена - сохранить в БД
3. При использовании - проверить существование и удалить
4. Или: хранить hash использованных токенов
5. Или: включить nonce/jti в token и проверять

```javascript
// Улучшенная версия
const resetPassword = catchAsync(async (req, res) => {
  const { id, jti } = await verifyToken(req.query.token);
  
  // Проверить, использован ли токен
  const tokenUsed = await TokenBlacklist.findOne({ where: { jti } });
  if (tokenUsed) {
    throw new ApiError(401, 'Token already used');
  }
  
  // Обновить пароль
  req.body.id = id;
  await userService.updateUser(req);
  
  // Добавить токен в blacklist
  await TokenBlacklist.create({ jti, used_at: new Date() });
  
  res.send({ success: true });
});
```

**Тест-кейсы**: TC-AUTH-010 (добавить шаг проверки повторного использования)

---

### FP-HIGH-004: Пароли могут попасть в логи

**Описание проблемы**:
- Morgan логирует HTTP requests
- Request body может содержать пароли
- Логи могут быть доступны unauthorized пользователям

**Проявление**:
```javascript
// src/app.js:20-21
app.use(morgan.successHandler);
app.use(morgan.errorHandler);
```

**Последствия**:
- ⚠️ Пароли в plain text в логах
- ⚠️ Security breach если логи скомпрометированы
- ⚠️ Compliance issues (GDPR, PCI-DSS)

**Вероятность**: ВЫСОКАЯ (пароли точно передаются в requests)

**Влияние**: ВЫСОКОЕ

**Рекомендации по митигации**:
1. Кастомизировать Morgan для фильтрации sensitive fields:
```javascript
morgan.token('filtered-body', (req) => {
  const body = { ...req.body };
  if (body.password) body.password = '[REDACTED]';
  return JSON.stringify(body);
});
```

2. Не логировать request body вообще в production
3. Использовать structured logging с filtering
4. Secure log storage с access control
5. Log rotation и automatic cleanup

**Тест-кейсы**: Новый test - проверить логи после auth requests

---

### FP-HIGH-005: Нет проверки на удаление последнего ADMIN

**Описание проблемы**:
- Можно удалить последнего пользователя с ролью ADMIN
- После этого никто не сможет выполнять административные функции

**Проявление**:
- DELETE `/v1/users/{adminId}` - нет проверки

**Последствия**:
- ⚠️ Потеря административного доступа
- ⚠️ Невозможность управлять системой
- ⚠️ Требуется прямое вмешательство в БД

**Вероятность**: НИЗКАЯ (требует специфических действий)

**Влияние**: ВЫСОКОЕ

**Рекомендации по митигации**:
1. Добавить проверку перед удалением:
```javascript
const deleteUser = async (userId) => {
  const user = await User.findByPk(userId);
  
  // Если это ADMIN - проверить, не последний ли
  if (user.role_id === 1) {
    const adminCount = await User.count({ where: { role_id: 1 } });
    if (adminCount <= 1) {
      throw new ApiError(400, 'Cannot delete the last admin user');
    }
  }
  
  await user.destroy();
};
```

2. Создать супер-admin аккаунт, который нельзя удалить
3. Warning при попытке удаления admin

**Тест-кейсы**: Новый test - TC-USER-012

---

## 3. СРЕДНИЕ точки отказа (Medium Severity)

### FP-MED-001: Email сервис недоступен

**Описание проблемы**:
- Forgot password зависит от email service
- SMTP сервер может быть недоступен
- Нет retry logic для email отправки

**Проявление**:
```javascript
// src/services/email.service.js
// Отправка email без retry logic
```

**Последствия**:
- ⚠️ Forgot password flow не работает
- ⚠️ Пользователи не могут восстановить пароль
- ⚠️ 500 error для пользователя

**Вероятность**: СРЕДНЯЯ (SMTP проблемы не редки)

**Влияние**: СРЕДНЕЕ (workaround: admin может сбросить пароль)

**Рекомендации по митигации**:
1. Добавить retry logic (3 попытки)
2. Queue system для emails (Bull, BeeQueue)
3. Fallback SMTP providers
4. Graceful error handling:
```javascript
try {
  await sendEmail();
} catch (error) {
  logger.error('Email failed:', error);
  // Не возвращать 500, а вернуть success
  // Или добавить в queue для retry
}
```

5. Monitoring email delivery rate
6. Alternative recovery methods (SMS, support ticket)

**Тест-кейсы**: TC-AUTH-009

---

### FP-MED-002: Отсутствие индексов в базе данных

**Описание проблемы**:
- Email поле должно быть индексировано (unique constraint)
- Но другие часто используемые поля могут не иметь индексов
- Slow queries при большом количестве данных

**Проявление**:
```javascript
// Миграция создает unique constraint, но индексы для поиска?
// Частые запросы: WHERE role_id = X, WHERE name LIKE '%X%'
```

**Последствия**:
- ⚠️ Медленные запросы при росте данных
- ⚠️ Full table scans
- ⚠️ Деградация performance
- ⚠️ Увеличение response time

**Вероятность**: ВЫСОКАЯ (при > 10,000 пользователей)

**Влияние**: СРЕДНЕЕ

**Рекомендации по митигации**:
1. Добавить индексы для часто используемых полей:
```sql
CREATE INDEX idx_user_role_id ON "user"(role_id);
CREATE INDEX idx_user_email ON "user"(email);  -- Возможно уже есть (unique)
CREATE INDEX idx_user_created ON "user"(created_date_time);
```

2. Analyze slow query log
3. EXPLAIN ANALYZE для оптимизации
4. Monitoring query performance
5. Pagination обязательна для списков

**Тест-кейсы**: E2E-SCENARIO-006 (load testing покажет проблему)

---

### FP-MED-003: modified_date_time не обновляется автоматически

**Описание проблемы**:
- В конфиге Sequelize установлено `timestamps: false`
- modified_date_time нужно обновлять вручную
- Можно забыть обновить

**Проявление**:
```javascript
// src/config/config.js:97
timestamps: false,
```

**Последствия**:
- ⚠️ Неактуальные timestamps
- ⚠️ Невозможно отследить, когда данные изменялись
- ⚠️ Audit trail неполный

**Вероятность**: СРЕДНЯЯ (человеческий фактор)

**Влияние**: СРЕДНЕЕ

**Рекомендации по митигации**:
1. **Вариант A**: Включить timestamps в Sequelize
2. **Вариант B**: Добавить hooks:
```javascript
user.beforeUpdate((instance) => {
  instance.modified_date_time = new Date();
});
```

3. **Вариант C**: Middleware для auto-update
4. Проверять в code review, что modified_date_time обновляется

**Тест-кейсы**: TC-USER-005 (проверить modified_date_time)

---

### FP-MED-004: Нет лимита на request body size

**Описание проблемы**:
- Express по умолчанию имеет лимит 100kb
- Но может быть изменен или не применяться
- Можно отправить очень большой payload

**Проявление**:
```javascript
// src/app.js:28
app.use(express.json());  // Лимит по умолчанию?
```

**Последствия**:
- ⚠️ Memory exhaustion attack
- ⚠️ DoS возможность
- ⚠️ Приложение может упасть (OOM)

**Вероятность**: НИЗКАЯ-СРЕДНЯЯ

**Влияние**: СРЕДНЕЕ-ВЫСОКОЕ

**Рекомендации по митигации**:
1. Явно установить лимит:
```javascript
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
```

2. Validация размера на уровне middleware
3. Monitoring memory usage
4. Rate limiting защитит от массовых атак

**Тест-кейсы**: TC-API-005

---

### FP-HIGH-006: Нет logout mechanism / Token revocation

**Описание проблемы**:
- Нет endpoint для logout
- Токены действительны до expiration
- Невозможно revoke токен при компрометации или logout

**Последствия**:
- ⚠️ Stolen token остается валидным
- ⚠️ Пользователь "логаутится" только на клиенте
- ⚠️ Security risk

**Вероятность**: СРЕДНЯЯ

**Влияние**: СРЕДНЕЕ-ВЫСОКОЕ

**Рекомендации по митигации**:
1. Реализовать logout endpoint с token blacklist:
```javascript
// POST /v1/auth/logout
const logout = async (req, res) => {
  const token = req.headers.authorization.split(' ')[1];
  await TokenBlacklist.create({ token, blacklisted_at: new Date() });
  res.send({ success: true });
};
```

2. JWT middleware проверяет blacklist
3. Redis для быстрого blacklist lookup
4. Cleanup expired tokens из blacklist

**Тест-кейсы**: Новый test - TC-AUTH-012

---

### FP-HIGH-007: Нет защиты от timing attacks при password comparison

**Описание проблемы**:
- bcrypt.compare может быть уязвим к timing attacks
- Атакующий может определить, существует ли email по времени ответа

**Проявление**:
```javascript
// src/services/auth.service.js:9
const isPasswordMatch = await decryptData(password, user.password);
```

**Последствия**:
- ⚠️ Enumeration атака (определить существующие emails)
- ⚠️ Облегчение brute force

**Вероятность**: НИЗКАЯ (bcrypt обычно защищен)

**Влияние**: СРЕДНЕЕ

**Рекомендации по митигации**:
1. Constant-time comparison где возможно
2. Одинаковое время ответа для существующих/несуществующих emails:
```javascript
const loginUser = async (email, password) => {
  const user = await getUserByEmail(email);
  
  // Всегда выполнять bcrypt, даже если user не найден
  const hashToCompare = user ? user.password : '$2b$10$dummy...';
  const isMatch = await bcrypt.compare(password, hashToCompare);
  
  if (!user || !isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }
  
  return user;
};
```

3. Rate limiting уменьшает риск

**Тест-кейсы**: Новый security test - измерить response time

---

## 4. СРЕДНИЕ точки отказа (Medium Severity)

### FP-MED-005: Error messages могут раскрывать sensitive информацию

**Описание проблемы**:
- В development mode возвращается stack trace
- Error messages могут содержать SQL queries, file paths
- Information disclosure vulnerability

**Проявление**:
```javascript
// src/middlewares/error.js
if (config.env === 'development') {
  // Может включать stack trace
}
```

**Последствия**:
- ⚠️ Раскрытие структуры кода
- ⚠️ Пути к файлам
- ⚠️ Database schema информация
- ⚠️ Помощь атакующему

**Вероятность**: ВЫСОКАЯ (в non-production environments)

**Влияние**: НИЗКОЕ-СРЕДНЕЕ

**Рекомендации по митигации**:
1. Generic error messages в production
2. Detailed errors только в logs (не в response)
3. Error codes вместо detailed messages
4. Sanitize error messages перед отправкой

**Тест-кейсы**: TC-ERR-002, TC-ERR-003

---

### FP-MED-006: CORS настроен для всех origins

**Описание проблемы**:
- CORS разрешен для всех origins (`*`)
- Любой сайт может делать запросы к API

**Проявление**:
```javascript
// src/app.js:40
app.use(cors());
app.options('*', cors());
```

**Последствия**:
- ⚠️ CSRF атаки возможны (если используются cookies)
- ⚠️ Любой сайт может использовать API
- ⚠️ Потенциальная утечка данных

**Вероятность**: СРЕДНЯЯ

**Влияние**: СРЕДНЕЕ

**Рекомендации по митигации**:
1. Ограничить allowed origins:
```javascript
const corsOptions = {
  origin: config.env === 'production' 
    ? ['https://yourapp.com', 'https://www.yourapp.com']
    : '*',
  credentials: true,
};
app.use(cors(corsOptions));
```

2. CSRF tokens если используются cookies
3. SameSite cookie attribute

**Тест-кейсы**: TC-API-003 (расширить для проверки restrictions)

---

### FP-MED-007: Нет input length restrictions

**Описание проблемы**:
- Joi validation не проверяет максимальную длину строк
- Можно отправить очень длинные строки

**Проявление**:
```javascript
// src/validations/auth.validation.js:8
name: Joi.string().required(),  // Нет .max()
```

**Последствия**:
- ⚠️ Database может отклонить (если есть VARCHAR limit)
- ⚠️ Memory issues
- ⚠️ Display issues на UI

**Вероятность**: НИЗКАЯ

**Влияние**: СРЕДНЕЕ

**Рекомендации по митигации**:
1. Добавить max length validation:
```javascript
name: Joi.string().required().max(255),
email: Joi.string().required().email().max(255),
description: Joi.string().max(1000),
```

2. Убедиться, что DB columns имеют соответствующие limits
3. Truncate или reject длинные строки

**Тест-кейсы**: Новый test - очень длинные строки

---

### FP-MED-008: Sequelize sync() может изменить production schema

**Описание проблемы**:
- `sequelize.sync()` может изменять схему БД
- В production должны использоваться только migrations

**Проявление**:
```javascript
// src/index.js:8
models.sequelize.sync();  // Опасно в production!
```

**Последствия**:
- ⚠️ Непреднамеренные изменения схемы
- ⚠️ Data loss при sync({ force: true })
- ⚠️ Downtime

**Вероятность**: НИЗКАЯ (только если код изменен)

**Влияние**: СРЕДНЕЕ-ВЫСОКОЕ

**Рекомендации по митигации**:
1. Отключить sync в production:
```javascript
if (config.env !== 'production') {
  await models.sequelize.sync();
} else {
  // Только проверка подключения
  await models.sequelize.authenticate();
}
```

2. Использовать только migrations в production
3. CI/CD автоматически запускает migrations
4. Protect production database

**Тест-кейсы**: Code review check

---

### FP-MED-009: Missing database transactions для критических операций

**Описание проблемы**:
- Некоторые операции должны быть atomic
- Нет явного использования transactions

**Примеры операций, требующих transactions**:
- Создание user + отправка email
- Update user + audit log
- Delete user + cleanup related data

**Последствия**:
- ⚠️ Partial updates при сбоях
- ⚠️ Data inconsistency
- ⚠️ Трудно rollback

**Вероятность**: НИЗКАЯ

**Влияние**: СРЕДНЕЕ

**Рекомендации по митигации**:
1. Использовать Sequelize transactions:
```javascript
const t = await sequelize.transaction();
try {
  const user = await User.create(userData, { transaction: t });
  await sendWelcomeEmail(user.email);
  await t.commit();
} catch (error) {
  await t.rollback();
  throw error;
}
```

2. Определить, какие операции критичны
3. Testing failure scenarios

**Тест-кейсы**: Integration test с database failures

---

### FP-MED-010: Cookie без Secure flag

**Описание проблемы**:
- Cookies используются (cookie-parser)
- Secure flag может отсутствовать

**Последствия**:
- ⚠️ Cookies передаются по HTTP (не только HTTPS)
- ⚠️ Man-in-the-middle возможен

**Вероятность**: СРЕДНЯЯ (если HTTPS не enforced)

**Влияние**: СРЕДНЕЕ

**Рекомендации по митигации**:
1. Установить secure flags:
```javascript
res.cookie('token', token, {
  httpOnly: true,
  secure: config.env === 'production',  // true в production
  sameSite: 'strict',
  maxAge: cookieExpirationHours * 60 * 60 * 1000
});
```

2. Enforce HTTPS в production
3. HSTS headers (helmet)

**Тест-кейсы**: Cookie security test

---

## 5. НИЗКИЕ точки отказа (Low Severity)

### FP-LOW-001: Swagger documentation может устареть

**Описание проблемы**:
- Swagger docs в JSDoc комментариях
- При изменении кода можно забыть обновить комментарии

**Последствия**:
- ⚠️ Неточная документация
- ⚠️ Confusion для API consumers
- ⚠️ Неверные integration

**Вероятность**: СРЕДНЯЯ

**Влияние**: НИЗКОЕ

**Рекомендации по митигации**:
1. Contract testing (сравнивать Swagger spec с реальным behavior)
2. Automated tools (swagger-diff)
3. Code review checklist
4. Periodic documentation review

**Тест-кейсы**: TC-DOC-001, TC-DOC-002

---

### FP-LOW-002: Нет API versioning strategy для будущего

**Описание проблемы**:
- API версия v1 захардкоджена
- Нет плана для v2, breaking changes

**Последствия**:
- ⚠️ Сложности с backward compatibility
- ⚠️ Breaking changes для clients

**Вероятность**: НИЗКАЯ (в краткосрочной перспективе)

**Влияние**: НИЗКОЕ

**Рекомендации по митигации**:
1. Semantic versioning для API
2. Deprecation policy
3. Multiple versions support
4. Migration guides

---

### FP-LOW-003: Console.log statements в коде

**Описание проблемы**:
- Debug console.log может остаться в production коде
- Performance impact (minimal)

**Последствия**:
- ⚠️ Unnecessary logging
- ⚠️ Может содержать sensitive info

**Вероятность**: НИЗКАЯ

**Влияние**: НИЗКОЕ

**Рекомендации по митигации**:
1. ESLint rule: no-console
2. Use logger вместо console.log
3. Code review

---

## 6. Сводная таблица точек отказа

| ID | Точка отказа | Severity | Probability | Impact | Priority |
|----|--------------|----------|-------------|--------|----------|
| FP-CRIT-001 | PostgreSQL недоступен | Critical | Medium | Critical | P0 |
| FP-CRIT-002 | JWT_SECRET issues | Critical | Low-Medium | Critical | P0 |
| FP-CRIT-003 | Migrations не выполнены | Critical | Medium | Critical | P0 |
| FP-CRIT-004 | CASCADE DELETE | Critical | Low | Critical | P0 |
| FP-CRIT-005 | SQL Injection | Critical | Low | Critical | P0 |
| FP-HIGH-001 | Connection Pool | High | Medium | High | P1 |
| FP-HIGH-002 | Rate Limiter dev mode | High | Medium | High | P1 |
| FP-HIGH-003 | Token invalidation | High | Medium | High | P1 |
| FP-HIGH-004 | Passwords в логах | High | High | High | P1 |
| FP-HIGH-005 | Последний ADMIN | High | Low | High | P1 |
| FP-HIGH-006 | Нет logout | High | Medium | Medium-High | P1 |
| FP-HIGH-007 | Timing attacks | High | Low | Medium | P1 |
| FP-MED-001 | Email service | Medium | Medium | Medium | P2 |
| FP-MED-002 | Индексы БД | Medium | High | Medium | P2 |
| FP-MED-003 | Timestamps manual | Medium | Medium | Medium | P2 |
| FP-MED-004 | Payload size | Medium | Low-Medium | Medium-High | P2 |
| FP-MED-005 | Error messages | Medium | High | Low-Medium | P2 |
| FP-MED-006 | CORS open | Medium | Medium | Medium | P2 |
| FP-MED-007 | No max length | Medium | Low | Medium | P2 |
| FP-MED-008 | Sync in production | Medium | Low | Medium-High | P2 |
| FP-MED-009 | No transactions | Medium | Low | Medium | P2 |
| FP-MED-010 | Cookie security | Medium | Medium | Medium | P2 |
| FP-LOW-001 | Swagger outdated | Low | Medium | Low | P3 |
| FP-LOW-002 | API versioning | Low | Low | Low | P3 |
| FP-LOW-003 | Console.log | Low | Low | Low | P3 |

---

## 7. Mitigation Roadmap

### Phase 1: Критические (немедленно)
1. ✅ Проверить и исправить role.model.js association (FP-CRIT-004)
2. ✅ Добавить DB connection retry logic (FP-CRIT-001)
3. ✅ Verify JWT_SECRET secure storage (FP-CRIT-002)
4. ✅ Automated migrations check (FP-CRIT-003)
5. ✅ SQL Injection testing (FP-CRIT-005)

### Phase 2: Высокие (первый спринт)
1. ✅ Фильтровать пароли из логов (FP-HIGH-004)
2. ✅ Проверка последнего ADMIN (FP-HIGH-005)
3. ✅ Реализовать logout endpoint (FP-HIGH-006)
4. ✅ Rate limiting для всех envs (FP-HIGH-002)
5. ✅ Token invalidation после reset password (FP-HIGH-003)

### Phase 3: Средние (второй спринт)
1. ✅ Добавить индексы в БД (FP-MED-002)
2. ✅ Request body size limits (FP-MED-004)
3. ✅ CORS restrictions (FP-MED-006)
4. ✅ Email retry logic (FP-MED-001)
5. ✅ Timestamps automation (FP-MED-003)

### Phase 4: Низкие (когда будет время)
1. ✅ Contract testing для Swagger (FP-LOW-001)
2. ✅ API versioning strategy (FP-LOW-002)
3. ✅ ESLint no-console (FP-LOW-003)

---

## 8. Monitoring и Alerting

### Метрики для отслеживания точек отказа

**Database**:
- Connection pool usage (alert if > 80%)
- Query execution time (alert if > 1s)
- Failed connections count
- Database availability (uptime)

**Authentication**:
- Failed login attempts per minute
- Rate limiting triggers per hour
- Invalid token attempts

**Performance**:
- Response time (95p, 99p)
- Memory usage
- CPU usage
- Error rate (alert if > 1%)

**Security**:
- SQL injection attempts (в логах)
- XSS attempts
- Authorization bypass attempts

### Recommended Alerts

**Critical** (немедленно):
- Database connection failed
- Application crashed
- Error rate > 5%
- All admin users deleted

**High** (в течение 15 минут):
- Connection pool > 90%
- Response time > 2s (95p)
- 10+ failed logins для одного user

**Medium** (в течение 1 часа):
- Email service failures
- Memory usage > 80%
- Unusual traffic patterns

---

## 9. Disaster Recovery

### Сценарии катастроф и recovery plans

#### DR-1: Полная потеря БД

**Сценарий**: PostgreSQL crashed, данные потеряны

**Recovery**:
1. Restore от последнего backup
2. Replay transaction logs (если есть)
3. Verify data integrity
4. Restart application

**Prevention**:
- Daily automated backups
- Point-in-time recovery (PITR)
- Database replication (master-slave)

---

#### DR-2: JWT_SECRET скомпрометирован

**Сценарий**: Secret key leaked

**Recovery**:
1. Немедленно изменить JWT_SECRET
2. Invalidate все существующие токены
3. Force re-login для всех пользователей
4. Audit logs для подозрительной активности
5. Notify affected users

**Prevention**:
- Secure secrets management
- Regular rotation
- Access control
- Audit logging

---

#### DR-3: Mass data deletion (случайный или злонамеренный)

**Сценарий**: Все users удалены

**Recovery**:
1. Restore от backup
2. Identify причину (audit logs)
3. Revoke compromised credentials
4. Implement additional safeguards

**Prevention**:
- Soft deletes вместо hard deletes
- Audit trail
- Backup strategy
- Access control для delete operations
- Confirmation для массовых операций

---

## 10. Security Hardening Checklist

По результатам анализа точек отказа:

### Must Have (P0)
- [x] JWT authentication работает
- [ ] SQL Injection защита verified
- [ ] XSS защита verified
- [x] Rate limiting в production
- [x] Password hashing (bcrypt)
- [ ] Authorization (RBAC) thoroughly tested
- [ ] HTTPS enforced (deployment concern)

### Should Have (P1)
- [ ] Token revocation / logout
- [ ] Password reset token one-time use
- [ ] Passwords не в логах
- [ ] Rate limiting во всех envs
- [ ] Last admin protection
- [ ] Input length validation
- [ ] Secure cookie flags

### Nice to Have (P2)
- [ ] CORS restrictions
- [ ] Database indices
- [ ] Email retry logic
- [ ] Timing attack protection
- [ ] Generic error messages
- [ ] Transaction support
- [ ] Payload size limits

---

## 11. Тестовое покрытие точек отказа

| Точка отказа | Покрыта тестами | Тест-кейсы |
|--------------|-----------------|------------|
| FP-CRIT-001 | ✅ Частично | TC-DB-001, TC-DB-002, E2E-010 |
| FP-CRIT-002 | ✅ Частично | TC-SEC-003 |
| FP-CRIT-003 | ✅ | TC-DB-001 |
| FP-CRIT-004 | ✅ | TC-ROLE-004 |
| FP-CRIT-005 | ✅ | TC-SEC-001 |
| FP-HIGH-001 | ✅ | TC-DB-003, E2E-006 |
| FP-HIGH-002 | ✅ | TC-AUTH-008 |
| FP-HIGH-003 | ⚠️ Частично | TC-AUTH-010 (нужен доп. шаг) |
| FP-HIGH-004 | ❌ | Нужен новый test |
| FP-HIGH-005 | ❌ | Нужен новый test |
| FP-HIGH-006 | ❌ | Нужен новый test |
| FP-HIGH-007 | ❌ | Нужен новый test |
| FP-MED-001 | ✅ | TC-AUTH-009 |
| FP-MED-002 | ⚠️ | E2E-006 покажет проблему |
| Остальные | ❌ | Нужны новые tests |

### Gap Analysis

**Требуются новые тест-кейсы для**:
- Password filtering в логах
- Last admin deletion prevention
- Logout functionality
- Token revocation
- Timing attack resistance
- Very long strings handling
- Cookie security flags

---

## 12. Continuous Risk Assessment

### Quarterly Review

**Вопросы для review**:
1. Появились ли новые точки отказа?
2. Изменились ли вероятности/влияние?
3. Были ли incidents в production?
4. Новые security vulnerabilities в dependencies?
5. Изменился ли threat landscape?

**Actions**:
- Update этого документа
- Создать новые тест-кейсы
- Update mitigation plans
- Re-prioritize risks

---

## Заключение

Идентифицировано **23 точки отказа**:
- 🔴 **5 Критических** - требуют немедленного внимания
- 🟠 **7 Высоких** - приоритет в следующем спринте
- 🟡 **8 Средних** - планировать на ближайшие релизы
- 🟢 **3 Низких** - по возможности

**Приоритет действий**:
1. Исправить FP-CRIT-004 (проверить role association)
2. Добавить retry logic для DB (FP-CRIT-001)
3. Verify security (FP-CRIT-005, FP-HIGH-004)
4. Implement token revocation (FP-HIGH-003, FP-HIGH-006)
5. Database optimization (FP-MED-002)

---

**Версия документа**: 1.0  
**Последнее обновление**: 31 марта 2026  
**Следующий review**: Через 3 месяца или после major changes
