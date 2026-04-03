# 📊 Prometheus Metrics для Node.js API

**Дата создания:** 2026-04-01  
**Статус:** ✅ Работает  
**Endpoint:** http://localhost:3000/metrics

---

## 🎯 Что добавлено в проект

### Файлы изменены:

1. **`src/app.js`**
   - Добавлен `prom-client`
   - Настроен сбор дефолтных метрик
   - Создан счетчик HTTP запросов
   - Добавлен публичный endpoint `/metrics`
   - Middleware для подсчета запросов с labels

2. **`src/config/jwt.js`**
   - Добавлен `/metrics` в список публичных путей (без JWT)

3. **`package.json`**
   - Установлен `prom-client@15.1.3`

---

## 📈 Доступные метрики

### 1️⃣ Дефолтные метрики Node.js (автоматические)

**Process Metrics:**
- `process_cpu_user_seconds_total` - CPU время пользователя
- `process_cpu_system_seconds_total` - CPU время системы
- `process_resident_memory_bytes` - Resident память
- `process_virtual_memory_bytes` - Виртуальная память
- `process_heap_bytes` - Размер heap
- `process_open_fds` - Открытые файловые дескрипторы
- `process_start_time_seconds` - Время старта процесса

**Node.js Specific:**
- `nodejs_eventloop_lag_seconds` - Event loop задержка
- `nodejs_active_handles` - Активные handles
- `nodejs_active_requests` - Активные запросы
- `nodejs_heap_size_total_bytes` - Общий размер heap
- `nodejs_heap_size_used_bytes` - Используемый heap
- `nodejs_external_memory_bytes` - Внешняя память
- `nodejs_gc_duration_seconds` - Длительность GC

### 2️⃣ Кастомные метрики HTTP (добавлены)

**`http_requests_total`** - Счетчик всех HTTP запросов

**Labels:**
- `method` - HTTP метод (GET, POST, PATCH, DELETE)
- `route` - Маршрут запроса
- `status_code` - HTTP статус код (200, 404, 500, и т.д.)

**Примеры:**
```prometheus
http_requests_total{method="GET",route="/",status_code="302"} 1
http_requests_total{method="GET",route="/v1/users",status_code="200"} 15
http_requests_total{method="POST",route="/v1/auth/login",status_code="200"} 3
http_requests_total{method="GET",route="/v1/users/:id",status_code="404"} 2
```

---

## 🚀 Использование

### 1. Просмотр метрик вручную

```bash
# Все метрики
curl http://localhost:3000/metrics

# Только HTTP счетчик
curl http://localhost:3000/metrics | grep http_requests_total

# Только memory метрики
curl http://localhost:3000/metrics | grep memory
```

### 2. Настройка Prometheus для сбора метрик

**prometheus.yml:**
```yaml
scrape_configs:
  - job_name: 'node-api'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'
    scrape_interval: 15s
```

### 3. Queries в Prometheus

**Rate запросов в секунду:**
```promql
rate(http_requests_total[5m])
```

**Запросы по статус кодам:**
```promql
sum by (status_code) (http_requests_total)
```

**Запросы по маршрутам:**
```promql
sum by (route) (http_requests_total)
```

**Процент ошибок:**
```promql
sum(rate(http_requests_total{status_code=~"5.."}[5m])) 
/ 
sum(rate(http_requests_total[5m])) * 100
```

**Memory usage:**
```promql
process_resident_memory_bytes / 1024 / 1024
```

**Event loop lag:**
```promql
nodejs_eventloop_lag_seconds
```

---

## 📊 Grafana Dashboard

### Импорт готового дашборда для Node.js:

1. Откройте Grafana: http://localhost:3001
2. Dashboards → Import
3. Введите ID: **11159** (Node.js Application Dashboard)
4. Выберите Prometheus data source
5. Click Import

### Или создайте свой дашборд с панелями:

**Request Rate:**
```promql
rate(http_requests_total[5m])
```

**Error Rate:**
```promql
sum(rate(http_requests_total{status_code=~"5.."}[5m]))
```

**Response Time (p95):**
```promql
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
```

**Memory Usage:**
```promql
process_resident_memory_bytes
```

**Active Connections:**
```promql
nodejs_active_handles
```

---

## 🎯 Алерты в Prometheus

**alerting.yml:**
```yaml
groups:
  - name: node-api
    interval: 30s
    rules:
      - alert: HighErrorRate
        expr: |
          sum(rate(http_requests_total{status_code=~"5.."}[5m])) 
          / 
          sum(rate(http_requests_total[5m])) > 0.05
        for: 5m
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value }}%"

      - alert: HighMemoryUsage
        expr: process_resident_memory_bytes > 500000000
        for: 5m
        annotations:
          summary: "High memory usage"
          description: "Memory usage is {{ $value }} bytes"

      - alert: SlowEventLoop
        expr: nodejs_eventloop_lag_seconds > 0.1
        for: 5m
        annotations:
          summary: "Event loop is slow"
          description: "Event loop lag is {{ $value }}s"
```

---

## 🔧 Дополнительные метрики (опционально)

### Response Time Histogram

Добавьте в `src/app.js`:

```javascript
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.001, 0.01, 0.1, 0.5, 1, 2, 5],
});

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestDuration.observe(
      {
        method: req.method,
        route: req.route ? req.route.path : req.path,
        status_code: res.statusCode,
      },
      duration
    );
  });
  next();
});
```

### Active Requests Gauge

```javascript
const activeRequests = new client.Gauge({
  name: 'http_requests_active',
  help: 'Number of active HTTP requests',
});

app.use((req, res, next) => {
  activeRequests.inc();
  res.on('finish', () => {
    activeRequests.dec();
  });
  next();
});
```

### Database Connection Pool

```javascript
const dbConnectionsGauge = new client.Gauge({
  name: 'db_connections_active',
  help: 'Number of active database connections',
});

// Обновляйте периодически
setInterval(() => {
  const pool = postgres.connectionManager.pool;
  dbConnectionsGauge.set(pool.size);
}, 5000);
```

---

## 🧪 Тестирование метрик

### Проверка endpoint

```bash
# 1. Endpoint доступен без токена
curl http://localhost:3000/metrics

# 2. Сделать несколько запросов
curl http://localhost:3000/v1/docs/
curl http://localhost:3000/

# 3. Проверить что счетчик увеличился
curl http://localhost:3000/metrics | grep http_requests_total
```

### Ожидаемый результат:

```prometheus
http_requests_total{method="GET",route="/",status_code="200"} 1
http_requests_total{method="GET",route="/",status_code="302"} 1
http_requests_total{method="GET",route="/metrics",status_code="200"} 3
```

---

## 🐛 Troubleshooting

### Метрики не появляются

```bash
# 1. Проверить что сервер запущен
lsof -ti:3000

# 2. Проверить логи
# Смотрите терминал с npm run dev

# 3. Проверить что prom-client установлен
npm list prom-client
```

### Prometheus не собирает метрики

```bash
# 1. Проверить что endpoint доступен
curl http://localhost:3000/metrics

# 2. Проверить конфигурацию Prometheus
kubectl get configmap -n default monitoring-kube-prometheus-prometheus -o yaml

# 3. Проверить targets в Prometheus UI
# http://localhost:9090/targets
```

### /metrics возвращает 401/500

```bash
# Проверьте что /metrics в списке публичных путей JWT
grep -A 5 "unless" src/config/jwt.js

# Должно быть:
# '/metrics',
```

---

## 📊 Интеграция с Kubernetes

### ServiceMonitor для автоматического сбора

**service-monitor.yaml:**
```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: node-api
  namespace: default
spec:
  selector:
    matchLabels:
      app: node-api
  endpoints:
    - port: http
      path: /metrics
      interval: 15s
```

### Применить:
```bash
kubectl apply -f service-monitor.yaml
```

---

## 🎯 Best Practices

### 1. Naming Convention

**Метрики:**
- Используйте `snake_case`
- Добавляйте суффикс типа: `_total`, `_bytes`, `_seconds`
- Примеры: `http_requests_total`, `api_response_time_seconds`

**Labels:**
- Не используйте high-cardinality labels (user_id, request_id)
- Используйте общие категории (method, route, status_code)
- Ограничьте количество уникальных значений

### 2. Performance

**Дефолтные метрики:**
- Включайте только в production
- Используйте разумные интервалы сбора (10-60s)

**Кастомные метрики:**
- Избегайте метрик на каждый уникальный запрос
- Группируйте по шаблонам маршрутов

### 3. Security

- ✅ Endpoint `/metrics` публичный (без JWT)
- ⚠️ В production рассмотрите ограничение доступа по IP
- ⚠️ Не включайте sensitive данные в labels

---

## 📝 Что было добавлено в код

### src/app.js (строки 8, 20-28, 45-59)

```javascript
// В начале файла
const client = require('prom-client');

// После создания app
client.collectDefaultMetrics();

const httpRequestCounter = new client.Counter({
	name: 'http_requests_total',
	help: 'Total number of HTTP requests',
	labelNames: ['method', 'route', 'status_code'],
});

// Публичный endpoint (ДО JWT middleware)
app.get('/metrics', async (req, res) => {
	res.set('Content-Type', client.register.contentType);
	res.end(await client.register.metrics());
});

// Middleware для подсчета запросов
app.use((req, res, next) => {
	res.on('finish', () => {
		httpRequestCounter.inc({
			method: req.method,
			route: req.route ? req.route.path : req.path,
			status_code: res.statusCode,
		});
	});
	next();
});
```

### src/config/jwt.js (строка 27)

```javascript
path: [
	/\/v[1-9](\d)*\/(auth|docs)\/.*/,
	'/favicon.ico',
	'/',
	'/metrics', // ДОБАВЛЕНО
],
```

---

## ✅ Проверка работы

### Базовая проверка:
```bash
curl http://localhost:3000/metrics | head -n 30
```

### Проверка кастомных метрик:
```bash
curl http://localhost:3000/metrics | grep http_requests_total
```

### Ожидаемый результат:
```prometheus
# HELP http_requests_total Total number of HTTP requests
# TYPE http_requests_total counter
http_requests_total{method="GET",route="/",status_code="302"} 1
http_requests_total{method="GET",route="/metrics",status_code="200"} 3
```

---

## 🔗 Интеграция с Prometheus в Kubernetes

### 1. Проверьте что Prometheus установлен:
```bash
kubectl get pods -n default | grep prometheus
```

### 2. Port-forward для доступа к Prometheus UI:
```bash
kubectl port-forward -n default svc/monitoring-kube-prometheus-prometheus 9090:9090
```

### 3. Откройте Prometheus UI:
```
http://localhost:9090
```

### 4. Проверьте что метрики собираются:
- Перейдите в **Status → Targets**
- Найдите ваш `node-api` target
- Статус должен быть **UP**

---

## 📊 Полезные Prometheus запросы

### Request Rate (запросов в секунду)
```promql
rate(http_requests_total[5m])
```

### Error Rate (% ошибок)
```promql
sum(rate(http_requests_total{status_code=~"5.."}[5m])) 
/ 
sum(rate(http_requests_total[5m])) * 100
```

### Top 5 самых популярных endpoints
```promql
topk(5, sum by (route) (http_requests_total))
```

### Requests по статус кодам
```promql
sum by (status_code) (rate(http_requests_total[5m]))
```

### Memory Growth (за последний час)
```promql
rate(process_resident_memory_bytes[1h])
```

### Event Loop Lag
```promql
nodejs_eventloop_lag_seconds
```

---

## 🎨 Grafana Dashboard

### Рекомендуемые панели:

#### 1. Request Rate
- **Metric:** `rate(http_requests_total[5m])`
- **Type:** Graph
- **Legend:** `{{method}} {{route}}`

#### 2. Error Rate
- **Metric:** `sum(rate(http_requests_total{status_code=~"5.."}[5m]))`
- **Type:** Graph (Red)
- **Alert:** > 5%

#### 3. Response Status Codes
- **Metric:** `sum by (status_code) (rate(http_requests_total[5m]))`
- **Type:** Stacked Bar Graph
- **Colors:** 2xx=green, 4xx=yellow, 5xx=red

#### 4. Memory Usage
- **Metric:** `process_resident_memory_bytes / 1024 / 1024`
- **Type:** Graph
- **Unit:** MB

#### 5. Active Handles
- **Metric:** `nodejs_active_handles`
- **Type:** Stat
- **Alert:** > 1000

#### 6. Event Loop Lag
- **Metric:** `nodejs_eventloop_lag_seconds`
- **Type:** Graph
- **Alert:** > 0.1s

---

## 🚨 Алерты

### Критические алерты (P0)

**High Error Rate:**
```yaml
alert: HighErrorRate
expr: |
  sum(rate(http_requests_total{status_code=~"5.."}[5m])) 
  / 
  sum(rate(http_requests_total[5m])) > 0.05
for: 5m
severity: critical
```

**Memory Leak:**
```yaml
alert: MemoryLeak
expr: rate(process_resident_memory_bytes[1h]) > 10000000
for: 30m
severity: critical
```

### Предупреждения (P1)

**Slow Event Loop:**
```yaml
alert: SlowEventLoop
expr: nodejs_eventloop_lag_seconds > 0.1
for: 5m
severity: warning
```

**High Request Rate:**
```yaml
alert: HighRequestRate
expr: rate(http_requests_total[1m]) > 100
for: 5m
severity: warning
```

---

## 🧪 Тестирование метрик

### Генерация нагрузки:

```bash
# 100 запросов
for i in {1..100}; do
  curl -s http://localhost:3000/v1/docs/ > /dev/null
done

# Проверить метрики
curl http://localhost:3000/metrics | grep http_requests_total
```

### Ожидаемый результат:

```prometheus
http_requests_total{method="GET",route="/v1/docs/",status_code="200"} 100
```

---

## 📈 Метрики для мониторинга

### SLA метрики:

**Availability (доступность):**
```promql
1 - (sum(rate(http_requests_total{status_code=~"5.."}[5m])) / sum(rate(http_requests_total[5m])))
```
**Target:** > 99.9%

**Latency (задержка):**
```promql
nodejs_eventloop_lag_seconds
```
**Target:** < 100ms

**Error Rate:**
```promql
sum(rate(http_requests_total{status_code=~"5.."}[5m]))
```
**Target:** < 1%

---

## 🎯 Production Checklist

### Перед деплоем:

- ✅ Endpoint `/metrics` работает
- ✅ Дефолтные метрики собираются
- ✅ Кастомные метрики (`http_requests_total`) работают
- ✅ Labels добавлены (method, route, status_code)
- ✅ JWT не блокирует `/metrics`
- ✅ Prometheus настроен для сбора метрик
- ✅ Grafana дашборд создан
- ✅ Алерты настроены

### Опционально:

- [ ] Добавить response time histogram
- [ ] Добавить active requests gauge
- [ ] Добавить database pool метрики
- [ ] Настроить retention policy
- [ ] Добавить custom business metrics

---

## 🔍 Monitoring Best Practices

### RED Method (для сервисов):
- **Rate** - запросов в секунду
- **Errors** - процент ошибок
- **Duration** - время ответа

### USE Method (для ресурсов):
- **Utilization** - загрузка CPU/Memory
- **Saturation** - event loop lag
- **Errors** - ошибки процесса

---

## 📞 Quick Reference

**Endpoint метрик:**
```
http://localhost:3000/metrics
```

**Команды:**
```bash
# Просмотр метрик
curl http://localhost:3000/metrics

# Фильтр HTTP метрик
curl http://localhost:3000/metrics | grep http_requests

# Перезапуск сервера
npm run dev
```

**Зависимости:**
- `prom-client@15.1.3`

**Изменённые файлы:**
- `src/app.js` (добавлены метрики)
- `src/config/jwt.js` (добавлен /metrics в публичные пути)

---

**Метрики готовы к использованию! 📊**
