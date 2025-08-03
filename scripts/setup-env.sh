#!/bin/bash

# Betrade Environment Setup Script
# This script ensures all environment files and permissions are properly configured

set -e

echo "🔧 Setting up Betrade environment..."
echo "=================================="

# Get the project root directory
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

echo "📁 Project root: $PROJECT_ROOT"

# Function to create environment file if it doesn't exist
setup_env_file() {
    local env_file="$1"
    local template_file="$2"
    
    if [[ -f "$env_file" ]]; then
        echo "✅ $env_file already exists"
    else
        if [[ -f "$template_file" ]]; then
            echo "📝 Creating $env_file from $template_file"
            cp "$template_file" "$env_file"
        else
            echo "⚠️  Template $template_file not found, creating basic $env_file"
            # Create basic .env file
            cat > "$env_file" << EOF
# Basic Environment Configuration
NODE_ENV=development
PORT=5000

# Database
MONGO_PASSWORD=betrade123
MONGODB_URI=mongodb://admin:betrade123@mongodb-primary:27017,mongodb-secondary1:27017,mongodb-secondary2:27017/betrade?authSource=admin&replicaSet=rs0

# Redis
REDIS_PASSWORD=betrade123
REDIS_URL=redis://:betrade123@redis:6379

# Security
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# URLs
CLIENT_URL=http://localhost:3000
API_URL=http://localhost:5000
WS_URL=ws://localhost:5000

# Admin
ME_USERNAME=admin
ME_PASSWORD=admin123
EOF
        fi
    fi
}

# Set up environment files
echo "🌐 Setting up environment files..."
setup_env_file ".env" ".env.docker"
setup_env_file ".env.development" ".env.docker"
setup_env_file ".env.production" ".env.docker"

# Set up MongoDB keyfile permissions
echo "🔐 Setting up MongoDB keyfile permissions..."
if [[ -f "docker/mongodb/keyfile" ]]; then
    chmod 600 docker/mongodb/keyfile
    echo "✅ MongoDB keyfile permissions set"
else
    echo "⚠️  MongoDB keyfile not found - creating one..."
    mkdir -p docker/mongodb
    openssl rand -base64 756 > docker/mongodb/keyfile
    chmod 600 docker/mongodb/keyfile
    echo "✅ MongoDB keyfile created and permissions set"
fi

# Make initialization scripts executable
echo "🚀 Making scripts executable..."
find docker/mongodb -name "*.sh" -type f -exec chmod +x {} \;
find scripts -name "*.sh" -type f -exec chmod +x {} \;
echo "✅ Scripts are executable"

# Verify Docker Compose configuration
echo "🐳 Verifying Docker Compose configuration..."
if docker-compose config > /dev/null 2>&1; then
    echo "✅ Docker Compose configuration is valid"
else
    echo "❌ Docker Compose configuration has errors"
    echo "Running docker-compose config to show errors:"
    docker-compose config
    exit 1
fi

# Create necessary directories
echo "📁 Creating necessary directories..."
mkdir -p logs
mkdir -p data/mongodb
mkdir -p data/redis
mkdir -p client/dist
echo "✅ Directories created"

# Check if Docker is running
echo "🐳 Checking Docker status..."
if docker info > /dev/null 2>&1; then
    echo "✅ Docker is running"
else
    echo "❌ Docker is not running - please start Docker and try again"
    exit 1
fi

# Check available disk space
echo "💾 Checking disk space..."
AVAILABLE_SPACE=$(df . | awk 'NR==2 {print $4}')
REQUIRED_SPACE=2097152  # 2GB in KB

if [[ $AVAILABLE_SPACE -gt $REQUIRED_SPACE ]]; then
    echo "✅ Sufficient disk space available"
else
    echo "⚠️  Low disk space - please ensure at least 2GB is available"
fi

# Check network ports
echo "🌐 Checking required ports..."
PORTS=(80 443 3000 5000 6379 8081 8082 27017 27018 27019)
BUSY_PORTS=()

for port in "${PORTS[@]}"; do
    if lsof -i :$port > /dev/null 2>&1; then
        BUSY_PORTS+=($port)
    fi
done

if [[ ${#BUSY_PORTS[@]} -eq 0 ]]; then
    echo "✅ All required ports are available"
else
    echo "⚠️  The following ports are in use: ${BUSY_PORTS[*]}"
    echo "   Please stop services using these ports or use 'make down' if Betrade is already running"
fi

echo "=================================="
echo "✅ Environment setup completed!"
echo ""
echo "🎯 Next steps:"
echo "   1. Review .env file and update any configuration as needed"
echo "   2. Run 'make build' to build Docker images"
echo "   3. Run 'make up' to start the application"
echo ""
echo "📚 Useful commands:"
echo "   make help     - Show all available commands"
echo "   make build    - Build all Docker images"
echo "   make up       - Start all services"
echo "   make down     - Stop all services"
echo "   make logs     - View logs"
echo "   make health   - Check service health"
echo "=================================="