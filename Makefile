# Betrade Docker Commands

.PHONY: help build up down restart logs shell clean test

# Default command
help:
	@echo "Betrade Docker Management Commands:"
	@echo "  make build      - Build all Docker images"
	@echo "  make up         - Start all services"
	@echo "  make down       - Stop all services"
	@echo "  make restart    - Restart all services"
	@echo "  make logs       - View logs from all services"
	@echo "  make shell-api  - Access backend container shell"
	@echo "  make shell-db   - Access MongoDB shell"
	@echo "  make clean      - Remove all containers and volumes"
	@echo "  make test       - Run tests"
	@echo "  make dev        - Start in development mode"
	@echo "  make prod       - Start in production mode"

# Build all Docker images
build:
	docker-compose build --no-cache

# Start all services with proper initialization
up:
	@echo "🚀 Starting Betrade application stack..."
	@echo "========================================"
	docker-compose up -d
	@echo ""
	@echo "⏳ Waiting for containers to start..."
	@sleep 15
	@echo ""
	@echo "📋 Checking container health..."
	@docker-compose ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}"
	@echo ""
	@echo "🔧 MongoDB Replica Set initialization happens automatically during container startup..."
	@echo "Waiting for replica set to be ready..."
	@echo ""
	@echo "⏳ Waiting for MongoDB to be fully ready..."
	@sleep 20
	@echo ""
	@echo "👤 Creating admin and test users..."
	@docker-compose exec -T backend node /app/server/scripts/seed-admin.js || echo "⚠️ User seeding encountered issues - users may already exist"
	@echo ""
	@echo "🔍 Performing final health checks..."
	@docker-compose exec -T backend sh -c 'curl -f http://localhost:5000/api/health || echo "Backend health check failed"'
	@docker-compose exec -T frontend sh -c 'curl -f http://localhost:80 || echo "Frontend health check failed"'
	@echo ""
	@echo "========================================"
	@echo "✅ Betrade is running!"
	@echo ""
	@echo "🌐 Application URLs:"
	@echo "   Frontend: http://localhost:3000"
	@echo "   Nginx Proxy: http://localhost:80"
	@echo "   Backend API: http://localhost:5000"
	@echo "   API Health: http://localhost:5000/api/health"
	@echo ""
	@echo "🔧 Admin Tools:"
	@echo "   MongoDB Admin: http://localhost:8081"
	@echo "   Redis Commander: http://localhost:8082"
	@echo ""
	@echo "🔐 Login Credentials:"
	@echo "   Admin User:"
	@echo "     Email: admin@betrade.com"
	@echo "     Password: admin123"
	@echo "     Balance: \$$10,000"
	@echo ""
	@echo "   Test User:"
	@echo "     Email: test@betrade.com" 
	@echo "     Password: test123"
	@echo "     Balance: \$$1,000"
	@echo ""
	@echo "🎯 Next Steps:"
	@echo "   1. Open http://localhost:3000 in your browser"
	@echo "   2. Login with admin credentials to access admin features"
	@echo "   3. Check 'make logs' for any issues"
	@echo "========================================"

# Start in development mode
dev:
	docker-compose -f docker-compose.yml -f docker-compose.dev.yml up

# Start in production mode
prod:
	docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Stop all services
down:
	docker-compose down

# Restart all services
restart:
	docker-compose restart

# View logs
logs:
	docker-compose logs -f

# View specific service logs
logs-api:
	docker-compose logs -f backend

logs-web:
	docker-compose logs -f frontend

logs-db:
	docker-compose logs -f mongodb-primary mongodb-secondary1 mongodb-secondary2

# Access containers
shell-api:
	docker-compose exec backend sh

shell-db:
	docker-compose exec mongodb-primary mongosh -u admin -p ${MONGO_PASSWORD:-betrade123} --authenticationDatabase admin betrade

shell-redis:
	docker-compose exec redis redis-cli -a ${REDIS_PASSWORD:-betrade123}

# Clean everything
clean:
	docker-compose down -v
	docker system prune -f

# Run tests
test:
	docker-compose exec backend npm test

# Database operations
db-backup:
	docker-compose exec mongodb-primary mongodump --authenticationDatabase admin -u admin -p ${MONGO_PASSWORD:-betrade123} --db betrade --out /data/backup

db-restore:
	docker-compose exec mongodb-primary mongorestore --authenticationDatabase admin -u admin -p ${MONGO_PASSWORD:-betrade123} --db betrade /data/backup/betrade

# Health checks
health:
	@echo "Checking service health..."
	@curl -f http://localhost:5000/api/health || echo "❌ Backend is not healthy"
	@curl -f http://localhost:3000/health || echo "❌ Frontend is not healthy"
	@curl -f http://localhost:80/health || echo "❌ Nginx is not healthy"

# Initialize development environment
init:
	@echo "Initializing Betrade development environment..."
	cp .env.docker .env
	make build
	make up
	@echo "✅ Development environment ready!"