#!/bin/bash

# BeTrade Application Startup Script

set -e

echo "🚀 Starting BeTrade Application..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    echo "Visit: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    echo "Visit: https://docs.docker.com/compose/install/"
    exit 1
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Stop any existing containers
echo "🧹 Cleaning up existing containers..."
docker-compose down --remove-orphans

# Create necessary directories
echo "📁 Creating necessary directories..."
mkdir -p docker/nginx/ssl
mkdir -p data/mongodb
mkdir -p data/redis

# Check if we want development or production mode
if [ "$1" = "dev" ] || [ "$1" = "development" ]; then
    echo "🔧 Starting in DEVELOPMENT mode with hot reload..."
    echo ""
    echo "📊 Frontend (Dev Server): http://localhost:3000"
    echo "🔌 Backend API: http://localhost:5000"
    echo "🗄️  MongoDB Express: http://localhost:8081 (admin/admin123)"
    echo "📊 Redis Commander: http://localhost:8082"
    echo ""
    echo "🔥 Hot reload enabled - changes will reflect automatically!"
    
    # Start development environment
    docker-compose -f docker-compose.yml -f docker-compose.dev.yml up --build
else
    echo "🏭 Starting in PRODUCTION mode..."
    echo ""
    echo "🌐 Application: http://localhost (via Nginx)"
    echo "📊 Frontend: http://localhost:3000"
    echo "🔌 Backend API: http://localhost:5000"
    echo "🗄️  MongoDB Express: http://localhost:8081 (admin/admin123)"
    echo "📊 Redis Commander: http://localhost:8082"
    echo ""
    
    # Build and start production environment
    echo "🔨 Building production images..."
    docker-compose build
    
    echo "🚀 Starting services..."
    docker-compose up -d
    
    # Wait for services to be ready
    echo "⏳ Waiting for services to be ready..."
    sleep 15
    
    # Check health
    echo "🏥 Checking service health..."
    curl -f http://localhost:5000/api/health > /dev/null 2>&1 && echo "✅ Backend is healthy" || echo "❌ Backend is not responding"
    curl -f http://localhost:3000 > /dev/null 2>&1 && echo "✅ Frontend is healthy" || echo "❌ Frontend is not responding"
    
    echo ""
    echo "🎉 BeTrade is now running!"
    echo ""
    echo "📝 Default admin credentials:"
    echo "   Email: admin@betrade.com"
    echo "   Password: admin123 (please change this!)"
fi

echo ""
echo "🛑 To stop all services: docker-compose down"
echo "📖 To view logs: docker-compose logs -f"