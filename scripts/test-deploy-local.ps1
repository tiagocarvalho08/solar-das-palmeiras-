# Test Deploy Local (Simulating Production Architecture)

Write-Host "🛑 Clearing current environment..."
docker compose down --remove-orphans
docker network rm eixo-gateway -ErrorAction SilentlyContinue

Write-Host "🌐 Creating Shared Network (eixo-gateway)..."
docker network create eixo-gateway

Write-Host "🚀 Starting CORE Services (Database, Backend, Frontend, Nginx)..."
docker compose -f infra/docker/docker-compose.core.yml up -d --build

Write-Host "⏳ Waiting for database to be ready..."
Start-Sleep -Seconds 10

Write-Host "🚀 Starting CLIENT 1 Services..."
docker compose -f infra/docker/docker-compose.client1.yml up -d --build

Write-Host "✅ Deployment Simulation Complete!"
Write-Host "👉 Admin: https://localhost (Accept self-signed cert)"
Write-Host "👉 Client1: https://cliente1.eixo.localhost (Add entry to hosts file if needed)"
docker ps
