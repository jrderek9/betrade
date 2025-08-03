#!/bin/bash

echo "Waiting for MongoDB to be ready..."
sleep 10

echo "Initializing MongoDB replica set..."
docker-compose exec -T mongodb mongosh --eval "
try {
  rs.status();
  print('Replica set already initialized');
} catch(e) {
  rs.initiate({
    _id: 'rs0',
    members: [{ _id: 0, host: 'mongodb:27017' }]
  });
  print('Replica set initialized');
}
"

echo "MongoDB initialization complete!"