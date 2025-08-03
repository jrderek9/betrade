// MongoDB Replica Set Initialization Script
// This script runs during container initialization to set up the replica set

print('🔧 Starting MongoDB replica set initialization...');

try {
  // Wait for MongoDB to be ready
  var maxRetries = 30;
  var retryCount = 0;
  var isReady = false;
  
  while (!isReady && retryCount < maxRetries) {
    try {
      db.adminCommand('ping');
      isReady = true;
      print('✅ MongoDB is ready');
    } catch (e) {
      retryCount++;
      print('⏳ Waiting for MongoDB to be ready... attempt ' + retryCount);
      sleep(2000);
    }
  }
  
  if (!isReady) {
    throw new Error('MongoDB failed to start after ' + maxRetries + ' attempts');
  }
  
  // Check if replica set is already initialized
  var rsStatus;
  try {
    rsStatus = rs.status();
    if (rsStatus.ok === 1) {
      print('ℹ️ Replica set is already initialized');
      print('Current replica set status:');
      print('  Set: ' + rsStatus.set);
      print('  Members: ' + rsStatus.members.length);
      rsStatus.members.forEach(function(member) {
        var state = member.state === 1 ? 'PRIMARY' : 
                   member.state === 2 ? 'SECONDARY' : 
                   'OTHER (' + member.state + ')';
        print('    - ' + member.name + ' (' + state + ')');
      });
      
      // Create application database and user if not exists
      setupApplicationDatabase();
      print('✅ Replica set initialization completed (already exists)');
      return;
    }
  } catch (e) {
    if (e.code !== 94) { // 94 means replica set not initialized
      print('❌ Error checking replica set status: ' + e);
      throw e;
    }
    print('🚀 Replica set needs initialization');
  }
  
  // Initialize the replica set
  print('🔧 Initializing replica set...');
  
  var config = {
    _id: 'rs0',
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
    throw new Error('Failed to initialize replica set: ' + JSON.stringify(result));
  }
  
  // Wait for replica set to elect a primary
  print('⏳ Waiting for primary election...');
  var primaryElected = false;
  var waitCount = 0;
  var maxWait = 60; // 60 seconds max wait
  
  while (!primaryElected && waitCount < maxWait) {
    sleep(1000);
    waitCount++;
    
    try {
      var status = rs.status();
      if (status.ok === 1) {
        var primary = status.members.find(function(member) {
          return member.state === 1;
        });
        
        if (primary && primary.name === 'mongodb-primary:27017') {
          primaryElected = true;
          print('✅ Primary elected: ' + primary.name);
        }
      }
    } catch (e) {
      // Still waiting for replica set to be ready
    }
    
    if (waitCount % 10 === 0) {
      print('   Still waiting for primary election... (' + waitCount + 's)');
    }
  }
  
  if (!primaryElected) {
    throw new Error('Failed to elect primary within ' + maxWait + ' seconds');
  }
  
  // Set up application database
  setupApplicationDatabase();
  
  // Final status check
  var finalStatus = rs.status();
  print('📊 Final replica set status:');
  print('  Set: ' + finalStatus.set);
  print('  Primary: ' + finalStatus.members.find(function(m) { return m.state === 1; }).name);
  print('  Members: ' + finalStatus.members.length);
  
  print('✅ MongoDB replica set initialization completed successfully!');
  
} catch (error) {
  print('💥 Error during replica set initialization: ' + error);
  throw error;
}

// Function to set up application database and collections
function setupApplicationDatabase() {
  try {
    print('🔧 Setting up application database...');
    
    // Switch to betrade database
    var betradeDb = db.getSiblingDB('betrade');
    
    // Create collections if they don't exist
    var collections = ['users', 'markets', 'bets', 'transactions', 'sessions'];
    collections.forEach(function(collName) {
      try {
        betradeDb.createCollection(collName);
        print('✅ Collection "' + collName + '" created');
      } catch (e) {
        if (e.code === 48) { // Collection already exists
          print('ℹ️ Collection "' + collName + '" already exists');
        } else {
          throw e;
        }
      }
    });
    
    // Create indexes for better performance
    try {
      betradeDb.users.createIndex({ 'email': 1 }, { unique: true, background: true });
      betradeDb.users.createIndex({ 'username': 1 }, { unique: true, background: true });
      betradeDb.users.createIndex({ 'role': 1 }, { background: true });
      
      betradeDb.markets.createIndex({ 'status': 1, 'startTime': 1 }, { background: true });
      betradeDb.markets.createIndex({ 'category': 1, 'status': 1 }, { background: true });
      
      betradeDb.bets.createIndex({ 'userId': 1, 'status': 1 }, { background: true });
      betradeDb.bets.createIndex({ 'marketId': 1, 'status': 1 }, { background: true });
      betradeDb.bets.createIndex({ 'createdAt': -1 }, { background: true });
      
      betradeDb.transactions.createIndex({ 'userId': 1, 'createdAt': -1 }, { background: true });
      betradeDb.transactions.createIndex({ 'type': 1, 'status': 1 }, { background: true });
      
      betradeDb.sessions.createIndex({ 'sessionId': 1 }, { unique: true, background: true });
      betradeDb.sessions.createIndex({ 'expiresAt': 1 }, { expireAfterSeconds: 0, background: true });
      
      print('✅ Database indexes created');
    } catch (e) {
      print('⚠️ Some indexes may already exist: ' + e.message);
    }
    
    print('✅ Application database setup completed');
  } catch (error) {
    print('❌ Error setting up application database: ' + error);
    throw error;
  }
}