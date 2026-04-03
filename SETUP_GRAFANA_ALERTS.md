# 🚨 Быстрая настройка алертов в Grafana

## 📍 Шаг 1: Откройте Grafana

```
http://localhost:3002
```

**Логин:**
- Username: `admin`
- Password: задайте при запуске Grafana (`GF_SECURITY_ADMIN_PASSWORD`) или через `grafana cli admin reset-admin-password`

---

## 📍 Шаг 2: Создайте Contact Point

1. Перейдите: **Alerting** → **Contact points** (левое меню)
   ```
   http://localhost:3002/alerting/notifications
   ```

2. Нажмите **Add contact point**

3. Настройте (пример для Telegram):
   ```
   Name: telegram-alerts
   Integration: Telegram
   Bot Token: YOUR_BOT_TOKEN
   Chat ID: YOUR_CHAT_ID
   ```

4. **Test** → **Save contact point**

---

## 📍 Шаг 3: Создайте Alert Rule

1. Перейдите: **Alerting** → **Alert rules**
   ```
   http://localhost:3002/alerting/list
   ```

2. Нажмите **New alert rule**

3. **Настройка алерта:**

   ### 🔴 Пример 1: High Error Rate
   
   **Query A:**
   ```promql
   (sum(rate(http_requests_total{status_code=~"5.."}[5m])) 
    / 
    sum(rate(http_requests_total[5m]))) * 100
   ```
   
   **Expressions:**
   - B: Reduce (Last)
   - C: Threshold IS ABOVE `5`
   
   **Set alert condition:** `C`
   
   **Alert evaluation behavior:**
   - Folder: `Node API Alerts` (создастся автоматически)
   - Evaluation group: `node-api` (новая группа)
   - Evaluation interval: `1m`
   - Pending period: `2m`
   
   **Add annotations:**
   - `summary`: `Высокий процент server errors > 5%`
   - `description`: `Проверьте логи приложения`
   
   **Labels:**
   - `severity`: `critical`
   - `team`: `backend`

4. **Save rule and exit**

---

## 📍 Шаг 4: Настройте Notification Policy

1. Перейдите: **Alerting** → **Notification policies**
   ```
   http://localhost:3002/alerting/routes
   ```

2. **Default policy** уже существует → нажмите **Edit**

3. Настройте:
   ```
   Contact point: telegram-alerts (или ваш Contact Point)
   Group by: alertname, severity
   Timing:
     - Group wait: 30s
     - Group interval: 5m
     - Repeat interval: 4h
   ```

4. **Save policy**

---

## 📍 Шаг 5: Создайте ещё алерты

### 🟡 High Memory Usage

**Query:**
```promql
process_resident_memory_bytes / 1024 / 1024
```
**Threshold:** `IS ABOVE 400` (MB)
**For:** `5m`
**Severity:** `warning`

### ⚡ High Request Rate

**Query:**
```promql
rate(http_requests_total[1m])
```
**Threshold:** `IS ABOVE 50`
**For:** `3m`
**Severity:** `info`

### 🔴 API Down

**Query:**
```promql
up{job="node-api"}
```
**Threshold:** `IS BELOW 1`
**For:** `1m`
**Severity:** `critical`

---

## 🧪 Проверка алертов

### Симулируйте условия для срабатывания:

```bash
# Высокая нагрузка (HighRequestRate)
ab -n 10000 -c 200 http://localhost:3000/

# Проверьте статус через 3 минуты:
curl http://localhost:9090/api/v1/alerts | python3 -m json.tool
```

### Мониторьте алерты в реальном времени:

**Prometheus:**
```
http://localhost:9090/alerts
```

**Grafana:**
```
http://localhost:3002/alerting/list
```

---

## 🎯 Результаты нагрузочного тестирования

После тестирования вы увидите изменения метрик в Grafana:

| Метрика | До теста | После теста |
|---------|----------|-------------|
| **Total Requests** | 62 | 16,162 |
| **Memory** | 120 MB | 252 MB |
| **Request Rate** | ~0.5 req/s | 50-2600 req/s (пиковые) |
| **Event Loop Lag** | 1 ms | 5 ms (при пике) |

**Графики в Grafana покажут:**
- Резкий рост Request Rate во время тестов
- Постепенный рост Memory
- Увеличение Event Loop Lag под нагрузкой
- Distribution HTTP статусов

---

## 📚 Дополнительная документация

- **Prometheus правила:** `/prometheus-alerts.yml`
- **Скрипт нагрузочного тестирования:** `/load-test.sh`
- **Полная документация:** `/docs/ALERTS_SETUP.md`

---

## 💡 Полезные команды

### Перезапустить Prometheus с новыми правилами:
```bash
curl -X POST http://localhost:9090/-/reload
```

### Проверить правила алертов:
```bash
curl -s http://localhost:9090/api/v1/rules | python3 -m json.tool
```

### Повторить нагрузочное тестирование:
```bash
./load-test.sh
```

### Проверить активные алерты:
```bash
curl -s http://localhost:9090/api/v1/alerts | python3 -m json.tool | grep -B 2 '"state": "firing"'
```
