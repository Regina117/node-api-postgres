# 📊 Настройка Grafana для мониторинга Node.js API

## 🎯 Проблема

- Node.js приложение работает на **хосте** (localhost:3000)
- Prometheus в Kubernetes **не видит** хост
- В Grafana нет данных о вашем приложении

---

## ✅ Решение: Использовать обратный прокси

### Способ 1: kubectl port-forward (временно)

```bash
# 1. Ваше приложение на localhost:3000
npm run dev

# 2. Сделайте метрики доступными для Prometheus
# (Метрики УЖЕ доступны на http://localhost:3000/metrics)

# 3. Откройте Grafana
kubectl port-forward -n default svc/monitoring-grafana 3001:80

# 4. Зайдите в Grafana (http://localhost:3001)
# Логин по умолчанию: admin
# Пароль из секрета кластера, например:
#   kubectl get secret -n default monitoring-grafana -o jsonpath="{.data.admin-password}" | base64 -d
```

---

## 📈 Добавление Data Source в Grafana вручную

### Шаг 1: Откройте Grafana
```
http://localhost:3001
```

### Шаг 2: Перейдите в Configuration → Data Sources

**Путь в UI:**
```
☰ Menu → Configuration → Data Sources → Add data source
```

### Шаг 3: Выберите Prometheus

### Шаг 4: Настройте URL

**Для просмотра метрик Node.js приложения НАПРЯМУЮ:**

⚠️ **Проблема:** Grafana в K8s не может достучаться до localhost:3000 хоста.

**Решение:** Используйте существующий Prometheus data source (уже настроен).

---

## 🔧 Правильное решение: Node Exporter как прокси

Для **простого просмотра метрик в dev** используйте:

### Вариант A: Просмотр через curl (рекомендуется для dev)

```bash
# Все метрики
curl http://localhost:3000/metrics

# HTTP метрики
curl http://localhost:3000/metrics | grep http_requests_total

# Memory
curl http://localhost:3000/metrics | grep memory

# CPU
curl http://localhost:3000/metrics | grep cpu
```

---

### Вариант B: Prometheus в Docker на хосте (для полноценного мониторинга)

Создайте `prometheus.yml` на хосте:

```yaml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'node-api'
    static_configs:
      - targets: ['host.docker.internal:3000']
    metrics_path: '/metrics'
```

Запустите Prometheus в Docker:

```bash
docker run -d \
  --name prometheus \
  -p 9091:9090 \
  -v $(pwd)/prometheus.yml:/etc/prometheus/prometheus.yml \
  prom/prometheus
```

Откройте Prometheus UI:
```
http://localhost:9091
```

Добавьте этот Prometheus в Grafana как data source:
```
URL: http://host.docker.internal:9091
```

---

## 🎯 Рекомендация для вашей ситуации

### Для DEV окружения:

**Просто используйте curl для проверки метрик:**
```bash
curl http://localhost:3000/metrics
```

Или установите **Prometheus и Grafana локально** (без Kubernetes):

```bash
# Prometheus
docker run -d --name prometheus -p 9091:9090 \
  -v $(pwd)/prometheus.yml:/etc/prometheus/prometheus.yml \
  prom/prometheus

# Grafana
docker run -d --name grafana -p 3002:3000 \
  grafana/grafana
```

---

### Для PRODUCTION (Kubernetes):

1. Задеплоить PostgreSQL в кластер
2. Задеплоить Node.js приложение
3. ServiceMonitor автоматически настроит Prometheus

---

## 🚨 Про ошибку 172.20.0.2:10257

**Это НЕ ваше приложение!**

- `172.20.0.2:10257` - это **kube-scheduler** (internal Kubernetes component)
- Эта ошибка **нормальна для kind** кластера
- Она не влияет на ваше приложение

**Как проверить:**
```bash
# Список всех targets в Prometheus
kubectl port-forward -n default svc/monitoring-kube-prometheus-prometheus 9090:9090

# Откройте: http://localhost:9090/targets
# Вы увидите kube-scheduler, kube-controller-manager и т.д.
# Ваше приложение (node-api) там НЕ будет, потому что оно на хосте
```

---

## ✅ Итоговая рекомендация

**Для вашего случая (dev окружение):**

1. **Оставьте приложение на хосте** (npm run dev на порту 3000)
2. **Метрики работают**: `curl http://localhost:3000/metrics`
3. **Для визуализации** - используйте Prometheus+Grafana в Docker на хосте (не в K8s)

**Команды:**

```bash
# 1. Создайте prometheus.yml
cat > /tmp/prometheus.yml << 'EOF'
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'node-api'
    static_configs:
      - targets: ['host.docker.internal:3000']
    metrics_path: '/metrics'
EOF

# 2. Запустите Prometheus
docker run -d --name prometheus \
  -p 9091:9090 \
  --add-host host.docker.internal:host-gateway \
  -v /tmp/prometheus.yml:/etc/prometheus/prometheus.yml \
  prom/prometheus

# 3. Проверьте
curl http://localhost:9091/targets
```

Хотите, чтобы я настроил это для вас?
