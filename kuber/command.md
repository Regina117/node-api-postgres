🚀 Основные команды для работы:

# Информация о кластере
kubectl cluster-info --context kind-sre-cluster

# Список нод
kubectl get nodes

# Все pods
kubectl get pods -A

# Создать deployment
kubectl create deployment nginx --image=nginx

# Список deployments
kubectl get deployments

# Список сервисов
kubectl get services

# Удалить кластер (когда не нужен)
kind delete cluster --name sre-cluster

💡 Полезные команды:

# Загрузить docker образ в kind
kind load docker-image my-image:tag --name sre-cluster

# Экспортировать kubeconfig
kind export kubeconfig --name sre-cluster

# Список всех кластеров
kind get clusters

# Логи ноды
docker logs sre-cluster-control-plane

📝 Для добавления kind в PATH постоянно:

# Уже добавлено в ~/.bashrc
# Для применения в текущей сессии:
export PATH="$HOME/.local/bin:$PATH"

Устанавливаем kube-prometheus-stack

helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm install monitoring prometheus-community/kube-prometheus-stack

🔍 Проверить список репозиториев:

# Список всех helm репозиториев
helm repo list

# Обновить репозитории
helm repo update

# Поиск charts в репозитории
helm search repo prometheus-community


🚀 Следующие шаги (если нужно установить Prometheus):

# 1. Обновить репозитории
helm repo update

# 2. Установить Prometheus stack
helm install prometheus prometheus-community/kube-prometheus-stack \
--namespace monitoring \
--create-namespace

# 3. Проверить установку
kubectl get pods -n monitoring


🎯 Как использовать Prometheus:
Проверить статус:
kubectl get pods -n default | grep -i prom
kubectl get svc -n default | grep -i prom

Получить доступ к UI:
Prometheus UI:

kubectl port-forward -n default svc/monitoring-kube-prometheus-prometheus 9090:9090
# Откройте: http://localhost:9090
Grafana UI:

kubectl port-forward -n default svc/monitoring-grafana 3001:80
# Откройте: http://localhost:3001
# Логин: admin
# Пароль: prom-operator
AlertManager UI:

kubectl port-forward -n default svc/monitoring-kube-prometheus-alertmanager 9093:9093
# Откройте: http://localhost:9093
