// Initialize replica set only if not already initialized
try {
  var status = rs.status();
  print("Replica set already initialized");
} catch (e) {
  print("Initializing replica set...");
  rs.initiate({
    _id: "rs0",
    members: [
      { _id: 0, host: "mongodb:27017" }
    ]
  });
  
  // Wait for replica set to be ready
  sleep(5000);
}

// Switch to betrade database
db = db.getSiblingDB('betrade');

// Create collections with indexes
db.createCollection('users');
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ username: 1 }, { unique: true });
db.users.createIndex({ 'referral.code': 1 });

db.createCollection('markets');
db.markets.createIndex({ status: 1, category: 1 });
db.markets.createIndex({ startTime: 1 });
db.markets.createIndex({ createdBy: 1 });

db.createCollection('bets');
db.bets.createIndex({ user: 1, status: 1 });
db.bets.createIndex({ market: 1, outcomeId: 1, type: 1, status: 1 });
db.bets.createIndex({ placedAt: -1 });

db.createCollection('transactions');
db.transactions.createIndex({ user: 1, createdAt: -1 });
db.transactions.createIndex({ reference: 1 });
db.transactions.createIndex({ type: 1, status: 1 });

db.createCollection('tipsters');
db.tipsters.createIndex({ user: 1 }, { unique: true });
db.tipsters.createIndex({ 'stats.followers': -1 });

db.createCollection('tips');
db.tips.createIndex({ tipster: 1, status: 1 });
db.tips.createIndex({ market: 1 });
db.tips.createIndex({ visibility: 1, createdAt: -1 });

// Create default admin user
db.users.insertOne({
  username: 'admin',
  email: 'admin@betrade.com',
  password: '$2a$10$YourHashedPasswordHere', // Change this!
  role: 'admin',
  balance: 10000,
  isVerified: true,
  isActive: true,
  createdAt: new Date()
});

print('Database initialization completed');