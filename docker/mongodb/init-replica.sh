#!/bin/bash

# MongoDB Replica Set Initialization Script
# This script robustly initializes the MongoDB replica set configuration

set -e

echo "🔧 Starting MongoDB replica set initialization..."

# Configuration
ADMIN_USER="admin"
ADMIN_PASSWORD="${MONGO_INITDB_ROOT_PASSWORD:-betrade123}"
REPLICA_SET_NAME="rs0"
MAX_RETRIES=30
RETRY_INTERVAL=5

# Function to wait for MongoDB to be ready
wait_for_mongo() {
    local host=$1
    local retries=0
    
    echo "⏳ Waiting for MongoDB on $host to be ready..."
    
    until mongosh --host "$host" --eval "db.adminCommand('ping')" --quiet > /dev/null 2>&1; do
        retries=$((retries + 1))
        if [ $retries -ge $MAX_RETRIES ]; then
            echo "❌ Failed to connect to MongoDB on $host after $MAX_RETRIES attempts"
            return 1
        fi
        echo "   Attempt $retries/$MAX_RETRIES - MongoDB not ready, waiting ${RETRY_INTERVAL}s..."
        sleep $RETRY_INTERVAL
    done
    
    echo "✅ MongoDB on $host is ready"
    return 0
}

# Function to check if replica set is already initialized
check_replica_status() {
    mongosh --host mongodb-primary:27017 --eval "
        try {
            var status = rs.status();
            if (status.ok === 1) {
                print('REPLICA_SET_INITIALIZED');
                exit(0);
            } else {
                print('REPLICA_SET_NOT_INITIALIZED');
                exit(1);
            }
        } catch (error) {
            if (error.code === 94) {
                print('REPLICA_SET_NOT_INITIALIZED');
                exit(1);
            } else {
                print('REPLICA_SET_ERROR: ' + error);
                exit(2);
            }
        }
    " --quiet 2>/dev/null
}

# Function to initialize replica set
initialize_replica_set() {
    echo "🚀 Initializing replica set '$REPLICA_SET_NAME'..."
    
    mongosh --host mongodb-primary:27017 --eval "
        try {
            var config = {
                _id: '$REPLICA_SET_NAME',
                version: 1,
                members: [
                    {
                        _id: 0,
                        host: 'mongodb-primary:27017',
                        priority: 2,
                        votes: 1
                    },
                    {
                        _id: 1,
                        host: 'mongodb-secondary1:27017',
                        priority: 1,
                        votes: 1
                    },
                    {
                        _id: 2,
                        host: 'mongodb-secondary2:27017',
                        priority: 1,
                        votes: 1
                    }
                ]
            };
            
            var result = rs.initiate(config);
            if (result.ok === 1) {
                print('✅ Replica set initialized successfully');
            } else {
                print('❌ Failed to initialize replica set: ' + JSON.stringify(result));
                exit(1);
            }
        } catch (error) {
            print('❌ Error initializing replica set: ' + error);
            exit(1);
        }
    "
    
    if [ $? -ne 0 ]; then
        echo "❌ Failed to initialize replica set"
        return 1
    fi
}

# Function to wait for replica set to be ready
wait_for_replica_set() {
    echo "⏳ Waiting for replica set to be ready..."
    local retries=0
    
    until mongosh --host mongodb-primary:27017 --eval "
        try {
            var status = rs.status();
            var primary = status.members.find(m => m.state === 1);
            if (primary && primary.name === 'mongodb-primary:27017') {
                print('PRIMARY_READY');
                exit(0);
            } else {
                print('PRIMARY_NOT_READY');
                exit(1);
            }
        } catch (error) {
            print('REPLICA_SET_ERROR: ' + error);
            exit(1);
        }
    " --quiet > /dev/null 2>&1; do
        retries=$((retries + 1))
        if [ $retries -ge $MAX_RETRIES ]; then
            echo "❌ Replica set failed to elect primary after $MAX_RETRIES attempts"
            return 1
        fi
        echo "   Attempt $retries/$MAX_RETRIES - Waiting for primary election..."
        sleep $RETRY_INTERVAL
    done
    
    echo "✅ Replica set is ready with primary elected"
    return 0
}

# Function to create application database and user
setup_application_database() {
    echo "🔧 Setting up application database and user..."
    
    mongosh --host mongodb-primary:27017 -u "$ADMIN_USER" -p "$ADMIN_PASSWORD" --authenticationDatabase admin --eval "
        try {
            // Switch to betrade database
            db = db.getSiblingDB('betrade');
            
            // Create application user
            var userExists = db.getUser('betrade_app');
            if (!userExists) {
                db.createUser({
                    user: 'betrade_app',
                    pwd: '$ADMIN_PASSWORD',
                    roles: [
                        {
                            role: 'readWrite',
                            db: 'betrade'
                        }
                    ]
                });
                print('✅ Application user created');
            } else {
                print('ℹ️ Application user already exists');
            }
            
            // Create collections with proper indexes
            var collections = ['users', 'markets', 'bets', 'transactions', 'sessions'];
            collections.forEach(function(collName) {
                if (!db.getCollectionNames().includes(collName)) {
                    db.createCollection(collName);
                    print('✅ Collection ' + collName + ' created');
                }
            });
            
            // Create indexes for better performance
            db.users.createIndex({ 'email': 1 }, { unique: true, background: true });
            db.users.createIndex({ 'username': 1 }, { unique: true, background: true });
            db.users.createIndex({ 'role': 1 }, { background: true });
            
            db.markets.createIndex({ 'status': 1, 'startTime': 1 }, { background: true });
            db.markets.createIndex({ 'category': 1, 'status': 1 }, { background: true });
            
            db.bets.createIndex({ 'userId': 1, 'status': 1 }, { background: true });
            db.bets.createIndex({ 'marketId': 1, 'status': 1 }, { background: true });
            db.bets.createIndex({ 'createdAt': -1 }, { background: true });
            
            db.transactions.createIndex({ 'userId': 1, 'createdAt': -1 }, { background: true });
            db.transactions.createIndex({ 'type': 1, 'status': 1 }, { background: true });
            
            db.sessions.createIndex({ 'sessionId': 1 }, { unique: true, background: true });
            db.sessions.createIndex({ 'expiresAt': 1 }, { expireAfterSeconds: 0, background: true });
            
            print('✅ Database indexes created');
            
        } catch (error) {
            print('❌ Error setting up database: ' + error);
            exit(1);
        }
    "
    
    if [ $? -ne 0 ]; then
        echo "❌ Failed to setup application database"
        return 1
    fi
    
    echo "✅ Application database setup completed"
}

# Function to display replica set status
show_replica_status() {
    echo "📊 Replica Set Status:"
    mongosh --host mongodb-primary:27017 -u "$ADMIN_USER" -p "$ADMIN_PASSWORD" --authenticationDatabase admin --eval "
        try {
            var status = rs.status();
            print('Replica Set: ' + status.set);
            print('Primary: ' + status.members.find(m => m.state === 1).name);
            print('Members: ' + status.members.length);
            status.members.forEach(function(member) {
                print('  - ' + member.name + ' (' + (member.state === 1 ? 'PRIMARY' : member.state === 2 ? 'SECONDARY' : 'OTHER') + ')');
            });
        } catch (error) {
            print('❌ Error getting status: ' + error);
        }
    " --quiet
}

# Main execution
main() {
    echo "🔧 MongoDB Replica Set Initialization Started"
    echo "=================================================="
    
    # Wait for all MongoDB instances to be ready
    wait_for_mongo "mongodb-primary:27017" || exit 1
    wait_for_mongo "mongodb-secondary1:27017" || exit 1  
    wait_for_mongo "mongodb-secondary2:27017" || exit 1
    
    # Check current replica set status
    echo "🔍 Checking replica set status..."
    local status=$(check_replica_status)
    
    if echo "$status" | grep -q "REPLICA_SET_INITIALIZED"; then
        echo "ℹ️ Replica set is already initialized"
        show_replica_status
    else
        echo "🚀 Replica set needs initialization"
        
        # Initialize replica set
        initialize_replica_set || exit 1
        
        # Wait for replica set to be ready
        wait_for_replica_set || exit 1
        
        # Setup application database
        setup_application_database || exit 1
        
        # Show final status
        show_replica_status
    fi
    
    echo "=================================================="
    echo "✅ MongoDB replica set initialization completed successfully!"
}

# Run main function
main "$@"