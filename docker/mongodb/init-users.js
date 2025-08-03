// Simple MongoDB initialization - create admin user
print('🔧 Creating admin user...');

try {
  // Switch to betrade database
  db = db.getSiblingDB('betrade');
  
  // Create admin user with bcrypt hashed password (admin123)
  const adminUser = {
    username: 'admin',
    email: 'admin@betrade.com',
    password: '$2a$10$cEVVx8LmpCsgyVMOU/MiSOihtMsSEMPvI8fVSwhGLKFMUwRJHO2VS', // admin123
    role: 'admin',
    balance: 10000,
    balances: {
      USD: 10000,
      EUR: 8500,
      GBP: 7500
    },
    isActive: true,
    isVerified: true,
    createdAt: new Date()
  };
  
  const result = db.users.insertOne(adminUser);
  if (result.acknowledged) {
    print('✅ Admin user created successfully');
    print('📧 Email: admin@betrade.com');
    print('🔑 Password: admin123');
  }
  
  // Create test user
  const testUser = {
    username: 'testuser',
    email: 'test@betrade.com',
    password: '$2a$10$y7ZeAonp0JYoRNMGuRDHHOxUTn/F5wMS/3FU8e6JQJBm/D6E92.hy', // test123
    role: 'user',
    balance: 1000,
    balances: {
      USD: 1000,
      EUR: 850,
      GBP: 750
    },
    isActive: true,
    isVerified: true,
    createdAt: new Date()
  };
  
  const testResult = db.users.insertOne(testUser);
  if (testResult.acknowledged) {
    print('✅ Test user created successfully');
    print('📧 Email: test@betrade.com');
    print('🔑 Password: test123');
  }
  
  // Create indexes
  db.users.createIndex({ 'email': 1 }, { unique: true });
  db.users.createIndex({ 'username': 1 }, { unique: true });
  
  print('✅ MongoDB initialization completed');
  
} catch (error) {
  print('❌ Error during initialization: ' + error);
}