# 🔧 SRE Monitoring Stack для Node.js API

## 🏗️ Архитектура мониторинга

```
┌─────────────────────────────────────────────────────────┐
│  Node.js API (localhost:3000)                           │
│  ├─ /metrics (Prometheus endpoint)                      │
│  ├─ prom-client (default + custom metrics)              │
│  └─ http_requests_total counter                         │
└──────────────────┬──────────────────────────────────────┘
                   │ scrape /metrics every 10s
                   ↓
┌─────────────────────────────────────────────────────────┐
│  Prometheus (localhost:9090)                            │
│  ├─ Scrapes metrics                                     │
│  ├─ Stores time-series data                             │
│  ├─ Evaluates alert rules                               │
│  └─ 9 alert rules configured                            │
└──────────────────┬──────────────────────────────────────┘
                   │ PromQL queries
                   ↓
┌─────────────────────────────────────────────────────────┐
│  Grafana (localhost:3002)                               │
│  ├─ Visualizes metrics                                  │
│  ├─ 2 dashboards configured                             │
│  ├─ Alerting rules (UI)                                 │
│  └─ Contact points for notifications                    │
└─────────────────────────────────────────────────────────┘
                   │
                   ↓
┌─────────────────────────────────────────────────────────┐
│  Notifications                                          │
│  ├─ Slack                                               │
│  ├─ Telegram                                            │
│  ├─ Email                                               │
│  └─ PagerDuty (production)                              │
└─────────────────────────────────────────────────────────┘
```

---

## 📊 Доступные метрики

### 🟦 Default Metrics (prom-client)

| Метрика | Описание |
|---------|----------|
| `process_cpu_seconds_total` | Общее время CPU |
| `process_resident_memory_bytes` | Используемая память (RSS) |
| `nodejs_heap_size_total_bytes` | Heap memory total |
| `nodejs_heap_size_used_bytes` | Heap memory used |
| `nodejs_eventloop_lag_seconds` | Event loop lag |
| `nodejs_active_handles_total` | Активные handles |
| `nodejs_active_requests_total` | Активные HTTP requests |
| `nodejs_gc_duration_seconds` | Garbage collection |

### 🟩 Custom Metrics

| Метрика | Описание |
|---------|----------|
| `http_requests_total{method, route, status_code}` | Счётчик всех HTTP запросов с labels |

### 🔍 Полезные PromQL запросы

#### Request Rate (RPS)
```promql
rate(http_requests_total[1m])
```

#### Error Rate (%)
```promql
(sum(rate(http_requests_total{status_code=~"5.."}[5m])) 
 / 
 sum(rate(http_requests_total[5m]))) * 100
```

#### Memory Growth (MB/min)
```promql
rate(process_resident_memory_bytes[5m]) / 1024 / 1024 * 60
```

#### p95 Latency (если добавить histogram)
```promql
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
```

---

## 🚨 Алерты

### Где настроены

1. **Prometheus:** `/prometheus-alerts.yml` (9 правил)
2. **Grafana:** UI-based alerting (нужно настроить вручную)

### Просмотр алертов

**Prometheus UI:**
```
http://localhost:9090/alerts
```

**Grafana UI:**
```
http://localhost:3002/alerting/list
```

### Список алертов

| # | Алерт | Severity | Порог | Задержка |
|---|-------|----------|-------|----------|
| 1 | HighErrorRate | 🔴 critical | 5xx > 5% | 2 мин |
| 2 | APIDown | 🔴 critical | up = 0 | 1 мин |
| 3 | HighMemoryUsage | 🔴 critical | > 500 MB | 5 мин |
| 4 | HighRequestRate | 🟡 warning | > 100 req/s | 3 мин |
| 5 | SlowEventLoop | 🟡 warning | > 100 ms | 2 мин |
| 6 | HighCPUUsage | 🟡 warning | > 80% | 5 мин |
| 7 | TooManyActiveHandles | 🟡 warning | > 1000 | 5 мин |
| 8 | IncreasingMemoryUsage | 🔵 info | +50 MB/10мин | 5 мин |
| 9 | HighClientErrorRate | 🔵 info | 4xx > 10% | 5 мин |

---

## 🚀 Результаты нагрузочного тестирования

### Производительность API

| Нагрузка | Throughput | Латентность (p50) | Латентность (p95) | Memory |
|----------|------------|-------------------|-------------------|--------|
| **Низкая** (10 concurrent) | 551 req/s | 18 ms | 28 ms | 125 MB |
| **Средняя** (50 concurrent) | 1,216 req/s | 41 ms | 75 ms | 145 MB |
| **Высокая** (100 concurrent) | **2,633 req/s** ⭐ | 38 ms | 58 ms | 229 MB |
| **Стресс** (200 concurrent) | 899 req/s ⚠️ | 222 ms | 287 ms | 252 MB |

### 🎯 Key Findings

✅ **Sweet spot:** 100 concurrent connections (2,633 req/s, 38ms latency)  
⚠️ **Bottleneck:** При 200+ concurrent throughput падает в 3 раза  
✅ **Memory stable:** Нет утечек памяти (252 MB под пиком)  
✅ **Event Loop:** Lag < 5ms до стресс-теста  

### 📊 Подробные результаты

См. детальный отчёт: `/docs/LOAD_TESTING_RESULTS.md`

---

## 🎓 Как использовать

### 1. Повторить нагрузочное тестирование

```bash
./load-test.sh
```

Скрипт автоматически:
- Запускает 4 теста с разной нагрузкой
- Показывает метрики после каждого теста
- Даёт ссылки на Grafana и Prometheus

### 2. Посмотреть метрики в Grafana

**Dashboard 1: Node.js API Monitoring (custom)**
```
http://localhost:3002/d/PTSqcpJWk/nodejs-application-dashboard
```

Панели:
- HTTP Request Rate
- HTTP Requests by Status Code
- Response Time Distribution
- Memory Usage
- Event Loop Lag
- Heap Statistics

**Dashboard 2: NodeJS Application Dashboard (ID: 11159)**
```
http://localhost:3002/d/XXXXX/nodejs-application-dashboard
```

### 3. Посмотреть алерты

**Prometheus:**
```
http://localhost:9090/alerts
```

Показывает:
- Inactive (зелёный) - алерт не срабатывает
- Pending (жёлтый) - условие выполнено, ждём "for" время
- Firing (красный) - алерт активен!

**Grafana:**
```
http://localhost:3002/alerting/list
```

### 4. Настроить уведомления в Grafana

См. `/SETUP_GRAFANA_ALERTS.md` для пошаговой инструкции:
- Contact Points (Telegram, Slack, Email)
- Alert Rules
- Notification Policies

---

## 🔧 Управление компонентами

### Запуск/остановка

#### Node.js API:
```bash
npm run dev
# http://localhost:3000
# http://localhost:3000/metrics
```

#### Prometheus:
```bash
# Запуск
docker run -d --name prometheus-host \
  --network host \
  -v $(pwd)/prometheus.yml:/etc/prometheus/prometheus.yml:ro \
  -v $(pwd)/prometheus-alerts.yml:/etc/prometheus/alerts.yml:ro \
  prom/prometheus \
  --config.file=/etc/prometheus/prometheus.yml \
  --web.enable-lifecycle

# Перезагрузка конфига
curl -X POST http://localhost:9090/-/reload

# Остановка
docker rm -f prometheus-host
```

#### Grafana:
```bash
# Запуск
docker run -d --name grafana-host \
  --network host \
  -e "GF_SERVER_HTTP_PORT=3002" \
  -e "GF_SECURITY_ADMIN_USER=admin" \
  -e "GF_SECURITY_ADMIN_PASSWORD=<your-secure-password>" \
  grafana/grafana

# Остановка
docker rm -f grafana-host

# Сброс пароля
docker exec grafana-host grafana cli admin reset-admin-password '<new-password>'
```

### Проверка здоровья

```bash
# Node.js API
curl http://localhost:3000/metrics

# Prometheus
curl http://localhost:9090/-/healthy

# Grafana
curl http://localhost:3002/api/health
```

---

## 📈 Production готовность

### ✅ Готово

- [x] Prometheus metrics endpoint
- [x] Custom metrics (http_requests_total)
- [x] Default Node.js metrics (memory, CPU, event loop)
- [x] Grafana dashboards (2 шт)
- [x] Alert rules (9 шт в Prometheus)
- [x] Нагрузочное тестирование выполнено
- [x] Документация

### ⚙️ TODO для production

- [ ] AlertManager для маршрутизации уведомлений
- [ ] Contact Points в Grafana (Slack/PagerDuty/Telegram)
- [ ] SLO/SLI метрики и мониторинг
- [ ] Histogram для latency tracking (p50, p95, p99)
- [ ] Distributed tracing (Jaeger/Tempo)
- [ ] Log aggregation (Loki + Promtail)
- [ ] Horizontal scaling (3-5 replicas)
- [ ] Load balancer
- [ ] Auto-scaling (Kubernetes HPA)

---

## 🎯 Next Steps

1. **Сейчас (Development):**
   - ✅ Мониторинг работает
   - ✅ Алерты настроены в Prometheus
   - ⚠️ Нужно настроить Contact Points в Grafana для получения уведомлений

2. **Перед Production:**
   - Установить AlertManager
   - Настроить PagerDuty/Opsgenie для on-call
   - Добавить histogram метрики для latency
   - Настроить log aggregation
   - Провести load testing на production-like окружении

3. **После деплоя Production:**
   - Мониторить SLO
   - Настроить runbooks для алертов
   - Post-mortem для инцидентов
   - Capacity planning на основе метрик

---

## 📚 Документация

| Документ | Описание |
|----------|----------|
| `prometheus.yml` | Конфигурация Prometheus |
| `prometheus-alerts.yml` | Правила алертов (9 шт) |
| `load-test.sh` | Скрипт нагрузочного тестирования |
| `docs/PROMETHEUS_METRICS.md` | Метрики и PromQL запросы |
| `docs/LOAD_TESTING_RESULTS.md` | Результаты тестирования |
| `docs/ALERTS_SETUP.md` | Подробная настройка алертов |
| `SETUP_GRAFANA_ALERTS.md` | Краткая инструкция для Grafana UI |
| `kuber/GRAFANA_SETUP.md` | История настройки стека |

---

## 💡 Полезные ссылки

- **Node.js Metrics:** http://localhost:3000/metrics
- **Prometheus UI:** http://localhost:9090
- **Prometheus Alerts:** http://localhost:9090/alerts
- **Grafana:** http://localhost:3002 (логин `admin`, пароль из вашей конфигурации)
- **Custom Dashboard:** http://localhost:3002/d/PTSqcpJWk/nodejs-application-dashboard
- **NodeJS Dashboard (11159):** http://localhost:3002/dashboards

---

**Версия:** 1.0  
**Последнее обновление:** 31 марта 2026
