# 🚨 Настройка алертов для Node.js API

## Где настроены алерты

### 1️⃣ Prometheus Alert Rules

**Файл:** `prometheus-alerts.yml`

Правила уже загружены в Prometheus и работают автоматически.

**9 правил алертов:**

| Алерт | Severity | Условие | Для чего |
|-------|----------|---------|----------|
| 🔴 **HighErrorRate** | critical | 5xx errors > 5% за 5 мин | Серверные ошибки |
| 🔴 **APIDown** | critical | API не отвечает 1 мин | Недоступность сервиса |
| 🔴 **HighMemoryUsage** | critical | Memory > 500MB за 5 мин | Утечки памяти |
| 🟡 **HighRequestRate** | warning | > 100 req/s за 3 мин | Повышенная нагрузка |
| 🟡 **SlowEventLoop** | warning | Event loop lag > 100ms | Блокировки в коде |
| 🟡 **HighCPUUsage** | warning | CPU > 80% за 5 мин | Проблемы с производительностью |
| 🟡 **TooManyActiveHandles** | warning | > 1000 handles за 5 мин | Утечки ресурсов |
| 🔵 **IncreasingMemoryUsage** | info | Memory +50MB за 10 мин | Возможная утечка |
| 🔵 **HighClientErrorRate** | info | 4xx errors > 10% за 5 мин | Проблемы с клиентами |

### 2️⃣ Grafana Alerting

**Где настраивать:** Grafana UI (http://localhost:3002)

**Логин:**
- Username: `admin`
- Password: значение из переменной окружения Grafana или сброс через CLI (не храните пароль в репозитории)

---

## 🎯 Как настроить алерты в Grafana (UI)

### Способ 1: Через существующие dashboards

1. Откройте dashboard:
   ```
   http://localhost:3002/d/PTSqcpJWk/nodejs-application-dashboard
   ```

2. Выберите любую панель (например, "Memory Usage")

3. Нажмите на панель → **Edit**

4. Перейдите на вкладку **Alert** (иконка колокольчика)

5. Создайте новое правило:
   - **Rule name:** `High Memory Alert`
   - **Conditions:**
     - WHEN `last()` of query `A`
     - IS ABOVE `400` (в MB)
   - **For:** `5m`
   - **Severity:** `warning`

6. **Notifications:**
   - Добавьте **Contact Point** (см. ниже)

7. Нажмите **Save**

### Способ 2: Через Alerting (рекомендую)

1. Откройте **Alerting** → **Alert rules**:
   ```
   http://localhost:3002/alerting/list
   ```

2. Нажмите **New alert rule**

3. Заполните:
   - **Rule name:** `High Error Rate`
   - **Query:**
     ```promql
     (sum(rate(http_requests_total{status_code=~"5.."}[5m])) 
      / 
      sum(rate(http_requests_total[5m]))) * 100
     ```
   - **Condition:** `IS ABOVE 5`
   - **For:** `2m`

4. **Labels & annotations:**
   - `severity: critical`
   - `team: backend`

5. **Save rule and exit**

---

## 📧 Настройка Contact Points (уведомления)

### Где настроить

```
http://localhost:3002/alerting/notifications
```

### Доступные каналы:

#### 1. Email (SMTP)
```yaml
Type: Email
Addresses: team@company.com
```

#### 2. Slack
```yaml
Type: Slack
Webhook URL: https://hooks.slack.com/services/YOUR/WEBHOOK/URL
Channel: #alerts
Username: Grafana
```

#### 3. Telegram
```yaml
Type: Telegram
Bot Token: YOUR_BOT_TOKEN
Chat ID: YOUR_CHAT_ID
```

#### 4. PagerDuty (для production)
```yaml
Type: PagerDuty
Integration Key: YOUR_KEY
Severity: critical
```

#### 5. Webhook (универсальный)
```yaml
Type: Webhook
URL: http://your-service.com/alerts
HTTP Method: POST
```

---

## 🔔 Notification Policies

После создания Contact Point настройте **Notification Policy**:

1. Откройте **Alerting** → **Notification policies**

2. Настройте маршрутизацию по severity:
   ```
   severity = critical  →  PagerDuty + Slack
   severity = warning   →  Slack
   severity = info      →  Email (не будит по ночам)
   ```

3. Настройте **Group by:** `alertname`

4. **Timings:**
   - Group wait: 30s
   - Group interval: 5m
   - Repeat interval: 4h

---

## 🧪 Проверка алертов

### Посмотреть текущий статус алертов

**Prometheus UI:**
```
http://localhost:9090/alerts
```

**Grafana UI:**
```
http://localhost:3002/alerting/list
```

### Симуляция алертов для тестирования

#### Тест 1: HighRequestRate (запустить > 100 req/s)
```bash
ab -n 10000 -c 200 http://localhost:3000/
```

#### Тест 2: APIDown (остановить приложение)
```bash
# Остановите npm run dev на 2 минуты
# Через 1 минуту сработает алерт APIDown
```

#### Тест 3: HighMemoryUsage (большая нагрузка)
```bash
# Запустить long-running стресс-тест
ab -n 100000 -c 300 -t 600 http://localhost:3000/metrics
```

---

## 📊 Мониторинг алертов

### Prometheus Alerts Page
```bash
http://localhost:9090/alerts
```
Показывает:
- Все правила алертов
- Текущее состояние (Inactive, Pending, Firing)
- Когда последний раз срабатывал
- Аннотации и labels

### Grafana Alerting
```bash
http://localhost:3002/alerting/list
```
Показывает:
- Unified alerting rules
- История срабатываний
- Contact points и их статус
- Notification policies

---

## 🏗️ Production рекомендации

### 1. AlertManager (для production)

Для production установите **AlertManager** для управления уведомлениями:

```yaml
# alertmanager.yml
global:
  slack_api_url: 'https://hooks.slack.com/services/YOUR/WEBHOOK'

route:
  group_by: ['alertname', 'cluster']
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  receiver: 'team-backend'
  
  routes:
  - match:
      severity: critical
    receiver: 'pagerduty-critical'
    continue: true
  
  - match:
      severity: warning
    receiver: 'slack-warnings'

receivers:
  - name: 'team-backend'
    slack_configs:
      - channel: '#backend-alerts'
        title: '{{ .GroupLabels.alertname }}'
        text: '{{ range .Alerts }}{{ .Annotations.description }}{{ end }}'
  
  - name: 'pagerduty-critical'
    pagerduty_configs:
      - service_key: 'YOUR_PAGERDUTY_KEY'
  
  - name: 'slack-warnings'
    slack_configs:
      - channel: '#backend-warnings'
```

Запуск AlertManager:
```bash
docker run -d --name alertmanager \
  --network host \
  -v $(pwd)/alertmanager.yml:/etc/alertmanager/alertmanager.yml \
  prom/alertmanager
```

Добавить в `prometheus.yml`:
```yaml
alerting:
  alertmanagers:
    - static_configs:
        - targets: ['localhost:9093']
```

### 2. SLO/SLI метрики

Настройте Service Level Objectives:

```yaml
# SLO: 99.9% availability
# SLI: процент успешных запросов

- alert: SLOViolation
  expr: |
    (
      sum(rate(http_requests_total{status_code!~"5.."}[30d]))
      /
      sum(rate(http_requests_total[30d]))
    ) < 0.999
  labels:
    severity: critical
  annotations:
    summary: "SLO нарушен: availability < 99.9%"
```

### 3. On-call rotation

Используйте PagerDuty/Opsgenie для:
- Escalation policies
- On-call schedules
- Ack/Silence алертов
- Post-mortem трекинг

---

## 🎓 Best Practices

1. **Не создавайте слишком много алертов** - alert fatigue
2. **Каждый алерт должен требовать действия** - иначе это не алерт
3. **Используйте runbooks** - добавьте ссылки на инструкции
4. **Тестируйте алерты** - убедитесь что они срабатывают
5. **Review алертов** - раз в месяц проверяйте актуальность
6. **Silence во время деплоя** - чтобы не создавать шум

---

## 📚 Полезные ссылки

- Prometheus Alerts: http://localhost:9090/alerts
- Grafana Alerting: http://localhost:3002/alerting/list
- Dashboard с метриками: http://localhost:3002/d/PTSqcpJWk/nodejs-application-dashboard
- Результаты нагрузочного тестирования: `/load-test.sh`
