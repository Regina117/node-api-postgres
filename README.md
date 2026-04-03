# Node API (PostgreSQL)

REST API на **Node.js**, **Express** и **PostgreSQL** (Sequelize), JWT, RBAC, Swagger.

## Основа проекта

За точку отсчёта взят boilerplate: **[japananh/node-express-postgres-boilerplate](https://github.com/japananh/node-express-postgres-boilerplate)**.

Поверх него добавлено:

| Направление | Что сделано |
|-------------|-------------|
| **QA** | Документация в `qa/` (планы, сценарии, чек-листы, команды, шаблоны) |
| **Тесты** | Автотесты Jest + Supertest в `tests/` (см. `tests/README.md`) |
| **Нагрузка** | Пример прогона `ab`, разбор метрик в `docs/LOAD_TESTING_RESULTS.md`, пример Grafana — `tests/GRAFANA_DASHBOARD_EXAMPLE.md` |
| **DevOps** | `Dockerfile`, манифесты в `kuber/`, примеры **Prometheus** / **Grafana** (`prometheus.yml`, `prometheus-alerts.yml`, `docs/SRE_MONITORING.md`, `docs/PROMETHEUS_METRICS.md`) |

В приложении: эндпоинт **`/metrics`** (prom-client), публичный для scrape.

## Быстрый старт

```bash
git clone https://github.com/Regina117/node-api-postgres.git
cd node-api-postgres
cp .env.example .env   # заполните переменные
yarn install          # или npm install
# миграции БД (Sequelize CLI — см. package.json / документацию Sequelize)
yarn dev              # или npm run dev
```

- **Swagger UI:** http://localhost:3000/v1/docs  
- **Автотесты:** `npm test` → подробности в `tests/README.md`  
- **QA-навигация:** `qa/README.md`

## Стек (кратко)

- Runtime: Node.js · Web: Express · БД: PostgreSQL · ORM: Sequelize  
- Auth: JWT · Права: AccessControl по ролям (`src/config/roles.js`)  
- Валидация: Joi · Документация API: Swagger (комментарии в роутах)

## Структура репозитория (важное)

```
src/           # приложение (как в исходном boilerplate)
tests/         # автотесты + стратегия тестирования
qa/            # QA-документация
kuber/         # Kubernetes (deployment, service, примеры мониторинга)
docs/          # мониторинг, алерты, нагрузочное тестирование
```

## Лицензия

Наследуется от используемых компонентов; уточните при публикации при необходимости.
