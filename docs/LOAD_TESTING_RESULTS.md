# 🚀 Результаты нагрузочного тестирования

**Дата:** 31 марта 2026  
**Инструмент:** Apache Bench (ab)  
**Среда:** Development (localhost)  
**Node.js версия:** 18  

---

## 📊 Сводная таблица результатов

| Тест | Запросов | Concurrent | Req/sec | Средняя латентность | p95 | p99 | Max | Memory (MB) |
|------|----------|------------|---------|---------------------|-----|-----|-----|-------------|
| **Warm-up** | 100 | 10 | 551 | 18 ms | 28 ms | 33 ms | 33 ms | 125 |
| **Средняя нагрузка** | 1,000 | 50 | 1,216 | 41 ms | 75 ms | 90 ms | 94 ms | 145 |
| **Высокая нагрузка** | 5,000 | 100 | 2,633 | 38 ms | 58 ms | 88 ms | 90 ms | 229 |
| **Стресс-тест** | 10,000 | 200 | 899 | 222 ms | 287 ms | 316 ms | 329 ms | 252 |

---

## 🎯 Детальный анализ

### ✅ Тест 1: Warm-up (100 requests, 10 concurrent)

**Цель:** Прогрев приложения и проверка базовой производительности

**Результаты:**
```
Requests per second:    551.51 [#/sec]
Time per request:       18.132 [ms] (mean)
Transfer rate:          5526.96 [Kbytes/sec]

Percentiles:
  50%     17 ms
  90%     24 ms
  95%     28 ms
  99%     33 ms
  100%    33 ms (longest request)
```

**Метрики после теста:**
- Total Requests: 62 → 162
- Memory: 120 MB → 125 MB
- Event Loop Lag: 1.06 ms → 1.08 ms

**Вывод:** 🟢 Отличная производительность при малой нагрузке.

---

### ✅ Тест 2: Средняя нагрузка (1,000 requests, 50 concurrent)

**Цель:** Симуляция нормальной production нагрузки

**Результаты:**
```
Requests per second:    1,215.90 [#/sec]
Time per request:       41.122 [ms] (mean)
Transfer rate:          4585.75 [Kbytes/sec]

Percentiles:
  50%     34 ms
  90%     61 ms
  95%     75 ms
  99%     90 ms
  100%    94 ms (longest request)
```

**Метрики после теста:**
- Total Requests: 162 → 1,162
- Memory: 125 MB → 145 MB (+20 MB)
- Event Loop Lag: 1.08 ms → 4.41 ms

**Вывод:** 🟢 API справляется с ~1,200 req/s без проблем. Латентность остаётся приемлемой.

---

### ✅ Тест 3: Высокая нагрузка (5,000 requests, 100 concurrent)

**Цель:** Проверка поведения при высокой нагрузке

**Результаты:**
```
Requests per second:    2,633.29 [#/sec]
Time per request:       37.975 [ms] (mean)
Transfer rate:          2144.69 [Kbytes/sec]

Percentiles:
  50%     33 ms
  90%     53 ms
  95%     58 ms
  99%     88 ms
  100%    90 ms (longest request)
```

**Метрики после теста:**
- Total Requests: 1,162 → 6,162
- Memory: 145 MB → 229 MB (+84 MB)
- Event Loop Lag: 4.41 ms → 4.98 ms

**Вывод:** 🟢 **Лучший результат!** API показывает максимальный throughput при 100 concurrent connections. Латентность даже лучше чем при средней нагрузке (37ms vs 41ms), что говорит о хорошей оптимизации.

---

### ⚠️ Тест 4: Стресс-тест (10,000 requests, 200 concurrent)

**Цель:** Найти точку отказа

**Результаты:**
```
Requests per second:    898.68 [#/sec]
Time per request:       222.548 [ms] (mean)
Transfer rate:          9030.90 [Kbytes/sec]

Percentiles:
  50%     212 ms
  90%     263 ms
  95%     287 ms
  99%     316 ms
  100%    329 ms (longest request)
```

**Метрики после теста:**
- Total Requests: 6,162 → 16,162
- Memory: 229 MB → 252 MB (+23 MB)
- Event Loop Lag: 4.98 ms → 0.72 ms (восстановился)

**Вывод:** 🟡 При 200 concurrent connections throughput **падает в 3 раза** (899 vs 2,633 req/s), а латентность **растёт в 6 раз** (222ms vs 37ms). Это узкое место приложения.

**Причины:**
- Node.js single-threaded природа
- Event loop начинает блокироваться
- Возможно достигли лимита open file descriptors

**Рекомендации для production:**
- Горизонтальное масштабирование (> 1 инстанс)
- Load balancer перед API
- Connection pooling для БД
- Rate limiting

---

## 📈 График производительности

```
Throughput (req/s)
    │
2633├─────────────────●  Тест 3 (sweet spot)
    │                /│\
1216├──────────●     / │ \
    │         /│\   /  │  \
 899├────────/─│─●────●   \  Тест 4 (деградация)
    │       /  │  │   │    \
 551├────●─────│──│───│─────
    │
    └──────────────────────────────
         10   50  100 200  (concurrent)
```

**Выводы:**
- **Оптимальная нагрузка:** 50-100 concurrent (1,200-2,600 req/s)
- **Точка деградации:** 200+ concurrent (latency >200ms)
- **Memory:** Линейный рост, утечек не обнаружено
- **Event Loop:** Стабильный до 100 concurrent

---

## 🚨 Настроенные алерты в Prometheus

Все алерты уже настроены и работают в Prometheus (`prometheus-alerts.yml`):

### 🔴 Critical Alerts

1. **HighErrorRate**: 5xx errors > 5% за 5 минут → срабатывает через 2 мин
2. **APIDown**: API не отвечает → срабатывает через 1 мин
3. **HighMemoryUsage**: Memory > 500MB → срабатывает через 5 мин

### 🟡 Warning Alerts

4. **HighRequestRate**: > 100 req/s → срабатывает через 3 мин
5. **SlowEventLoop**: Event loop lag > 100ms → срабатывает через 2 мин
6. **HighCPUUsage**: CPU > 80% → срабатывает через 5 мин
7. **TooManyActiveHandles**: > 1000 handles → срабатывает через 5 мин

### 🔵 Info Alerts

8. **IncreasingMemoryUsage**: Memory +50MB за 10 мин → срабатывает через 5 мин
9. **HighClientErrorRate**: 4xx errors > 10% → срабатывает через 5 мин

**Проверить статус:**
```
http://localhost:9090/alerts
```

---

## 📍 Что делать дальше

### 1. Настроить алерты в Grafana (уведомления)

Следуйте инструкциям в `/SETUP_GRAFANA_ALERTS.md`:
- Создайте Contact Point (Telegram/Slack/Email)
- Импортируйте Alert Rules из Prometheus
- Настройте Notification Policy

### 2. Оптимизация для production

На основе результатов тестирования:

#### Быстрые победы:
- ✅ Включить `compression` middleware (gzip)
- ✅ Добавить `rate limiting` (например, 100 req/min на IP)
- ✅ Настроить connection pool для Postgres

#### Долгосрочные:
- ⚙️ Horizontal scaling: 3-5 инстансов + Load Balancer
- ⚙️ Redis cache для частых запросов
- ⚙️ CDN для статических файлов
- ⚙️ Auto-scaling в Kubernetes (HPA)

### 3. SRE метрики (Golden Signals)

Мониторьте:
- **Latency**: p50, p95, p99 (сейчас 37ms p50)
- **Traffic**: requests/second (макс 2,633)
- **Errors**: 5xx rate (сейчас 0%)
- **Saturation**: Memory, CPU, Event Loop

### 4. SLO/SLI

Определите Service Level Objectives:
```
Availability: 99.9% (43 минуты downtime в месяц)
Latency p95: < 100ms
Error rate: < 0.5%
```

---

## 🔧 Troubleshooting

### Если алерты не срабатывают:

1. Проверьте Prometheus правила:
   ```bash
   curl http://localhost:9090/api/v1/rules
   ```

2. Проверьте текущие метрики:
   ```bash
   curl 'http://localhost:9090/api/v1/query?query=up{job="node-api"}'
   ```

3. Перезагрузите конфиг:
   ```bash
   curl -X POST http://localhost:9090/-/reload
   ```

### Если Grafana не отправляет уведомления:

1. Проверьте Contact Point (Test button)
2. Проверьте Notification Policy
3. Убедитесь что алерт в состоянии "Firing"
4. Проверьте логи Grafana:
   ```bash
   docker logs grafana-host | grep -i alert
   ```

---

## 📚 Дополнительные ресурсы

- **Prometheus Alerting:** https://prometheus.io/docs/alerting/latest/overview/
- **Grafana Alerting:** https://grafana.com/docs/grafana/latest/alerting/
- **SRE Workbook:** https://sre.google/workbook/table-of-contents/
- **Golden Signals:** https://sre.google/sre-book/monitoring-distributed-systems/
