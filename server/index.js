const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { createServer } = require('http');
const { Server } = require('socket.io');
const rateLimit = require('express-rate-limit');

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true
  }
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX || 100
});
app.use('/api/', limiter);

// Root route
app.get('/', (req, res) => {
  res.json({
    name: 'Betrade API',
    version: '1.0.0',
    status: 'running',
    timestamp: new Date().toISOString()
  });
});

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/markets', require('./routes/markets'));
app.use('/api/bets', require('./routes/bets'));
app.use('/api/bets', require('./routes/enhanced-bets')); // Enhanced bet types
app.use('/api/wallet', require('./routes/wallet'));
app.use('/api/cashout', require('./routes/cashout'));
app.use('/api/betbuilder', require('./routes/betbuilder'));
app.use('/api/tipsters', require('./routes/tipsters'));
app.use('/api/responsible-gambling', require('./routes/responsible-gambling'));
app.use('/api/live', require('./routes/live'));

// Socket.io for real-time updates
io.on('connection', (socket) => {
  console.log('New client connected');

  socket.on('join-market', (marketId) => {
    socket.join(`market-${marketId}`);
  });

  socket.on('leave-market', (marketId) => {
    socket.leave(`market-${marketId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

// Make io accessible to routes
app.set('io', io);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Enhanced MongoDB connection with retry logic
const mongoOptions = {
  serverSelectionTimeoutMS: 30000,
  connectTimeoutMS: 30000,
  socketTimeoutMS: 45000,
  maxPoolSize: 10,
  minPoolSize: 2,
  retryWrites: true,
  w: 'majority',
  readPreference: 'primaryPreferred',
  heartbeatFrequencyMS: 10000,
  maxIdleTimeMS: 300000,
  retryReads: true
};

const connectToMongoDB = async () => {
  const maxRetries = 10;
  const retryDelay = 5000; // 5 seconds
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`🔄 Connecting to MongoDB (attempt ${attempt}/${maxRetries})...`);
      
      await mongoose.connect(
        process.env.MONGODB_URI || 'mongodb://mongodb-primary:27017/betrade',
        mongoOptions
      );
      
      // Test the connection
      await mongoose.connection.db.admin().ping();
      console.log('✅ MongoDB connected successfully');
      console.log(`📊 Connected to database: ${mongoose.connection.db.databaseName}`);
      console.log(`🔗 Connection state: ${mongoose.connection.readyState}`);
      
      // Set up connection event listeners
      mongoose.connection.on('error', (err) => {
        console.error('❌ MongoDB connection error:', err);
      });
      
      mongoose.connection.on('disconnected', () => {
        console.warn('⚠️ MongoDB disconnected');
      });
      
      mongoose.connection.on('reconnected', () => {
        console.log('🔄 MongoDB reconnected');
      });
      
      return;
    } catch (error) {
      console.error(`❌ MongoDB connection attempt ${attempt} failed:`, error.message);
      
      if (attempt === maxRetries) {
        console.error(`💥 Failed to connect to MongoDB after ${maxRetries} attempts`);
        console.error('🔧 Please check if MongoDB replica set is properly initialized');
        process.exit(1);
      }
      
      console.log(`⏳ Waiting ${retryDelay/1000}s before retry...`);
      await new Promise(resolve => setTimeout(resolve, retryDelay));
    }
  }
};

// Start MongoDB connection
connectToMongoDB();

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});