# Betrade - Professional Betting Exchange Platform

A comprehensive betting exchange platform with advanced trading features, live betting, social tipster system, and responsible gambling tools. Fully containerized with Docker for easy deployment and scalability.

## 🚀 Key Features

### Core Betting Features
- **Exchange Betting**: Back and lay bets with automatic matching engine
- **Cash Out**: Dynamic cash-out calculations with real-time updates
- **Bet Builder**: Create custom accumulators with multiple selections
- **Live Betting**: Real-time match updates, statistics, and in-play betting
- **Order Book**: Professional trading interface with market depth visualization

### Advanced Trading Tools
- **Interactive Price Charts**: Real-time odds visualization with Canvas-based charts
- **Market Analytics**: Live statistics, volume tracking, and trend analysis
- **Order Book Depth**: Visual representation of market liquidity
- **Price Movement Indicators**: Real-time odds tracking with up/down indicators
- **Market Insights**: Implied probability, spread analysis, and market depth

### Enhanced User Experience
- **Rich Dashboard**: Comprehensive overview with real-time updates
- **Market Categories**: Sports, Politics, Crypto, Entertainment, and Finance markets
- **Advanced Filtering**: Sort by volume, time, matched percentage
- **Grid/List Views**: Multiple layout options for market browsing
- **Quick Actions**: Fast access to common betting operations
- **Portfolio Tracking**: Real-time P&L calculations and position management

### Real-Time Features
- **WebSocket Integration**: Live market updates and odds changes
- **Push Notifications**: Instant alerts for bet status changes
- **Live Market Stats**: Active traders, recent volume, price movements
- **Auto-Refresh**: Automatic data updates without page reload

### Social & Community Features
- **Expert Tipsters**: Follow professional tipsters with verified track records
- **Tip Sharing**: Copy tips from successful bettors
- **Leaderboards**: Weekly/monthly rankings based on ROI and profit
- **Bet Sharing**: Share successful bets with the community

### Responsible Gambling
- **Deposit/Loss/Wagering Limits**: Daily, weekly, and monthly limits
- **Time Restrictions**: Session limits and cool-off periods
- **Self-Exclusion**: Temporary timeouts and permanent exclusion options
- **Reality Checks**: Periodic activity reminders
- **Activity Reports**: Detailed gambling behavior analysis

### Financial Features
- **Multi-Currency Support**: USD, EUR, GBP, and major cryptocurrencies
- **Crypto Wallets**: BTC, ETH, USDT, USDC integration
- **Instant Deposits/Withdrawals**: Multiple payment methods
- **VIP Program**: Tiered rewards with cashback and exclusive benefits
- **Referral System**: Earn from referred users' activity

### Security & Compliance
- **JWT Authentication**: Secure token-based auth
- **Password Encryption**: BCrypt hashing for secure storage
- **SSL/TLS**: Encrypted data transmission
- **Rate Limiting**: API abuse prevention
- **Session Management**: Secure session handling

## Tech Stack

### Backend
- Node.js & Express.js
- MongoDB with Mongoose ODM
- Socket.io for real-time communication
- JWT authentication
- BCrypt for password hashing
- Redis for caching and sessions

### Frontend
- React 18 with Hooks
- Vite for fast development and building
- Tailwind CSS for modern styling
- Axios for API communication
- React Router v6 for navigation
- React Hot Toast for notifications
- Date-fns for date formatting
- Custom Canvas charts for data visualization
- HeroIcons for consistent iconography

## 🐳 Quick Start with Docker

### Prerequisites
- Docker Engine 20.10+
- Docker Compose 2.0+
- 4GB+ RAM available
- 10GB+ disk space

### Simple Setup (Recommended)

```bash
# Clone the repository
git clone https://github.com/jrderek9/betrade.git
cd betrade

# Start with Docker setup
./start.sh


🛑 To stop all services: docker-compose down
📖 To view logs: docker-compose logs -f


# Seed the database with sample data
docker-compose down
```

That's it! The platform will be available at:
- 🌐 Application: http://localhost (via Nginx)
- 📊 Frontend: http://localhost:3000
- 🔌 Backend API: http://localhost:5000
- 🗄️  MongoDB Express: http://localhost:8081 (admin/admin123)
- 📊 Redis Commander: http://localhost:8082

## 🔐 Default Login Credentials

### Administrator Account
- **Email:** `admin@betrade.com`
- **Password:** `admin123`
- **Username:** `admin`
- **Role:** Admin
- **Starting Balance:** $10,000

### Test User Accounts (created by seed script)
- **trader1@betrade.com** / **password123** - Balance: $5,000
- **trader2@betrade.com** / **password123** - Balance: $10,000
- **whale@betrade.com** / **password123** - Balance: $100,000
- **analyst@betrade.com** / **password123** - Balance: $25,000
- **casual@betrade.com** / **password123** - Balance: $1,000

## 📊 Seeded Sample Data

The seed script creates a rich dataset for testing:

- **75 Markets** across different categories:
  - Sports (Football, Basketball, Tennis, etc.)
  - Politics (Elections, Policy decisions)
  - Crypto (Price predictions, market dominance)
  - Entertainment (Awards, Box office)
  - Finance (Stock indices, commodities)

- **350 Sample Bets** with various statuses:
  - Pending, Matched, Won, Lost
  - Different bet types (Back/Lay)
  - Realistic stake amounts

- **Market Features**:
  - Live and upcoming markets
  - Realistic odds and volumes
  - Multiple outcomes per market
  - Commission rates

## 🏗️ Architecture

### Service Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│                 │     │                 │     │                 │
│    Frontend     │────▶│     Nginx       │────▶│    Backend      │
│   (React/Vite)  │     │ (Reverse Proxy) │     │  (Node/Express) │
│                 │     │                 │     │                 │
└─────────────────┘     └─────────────────┘     └────────┬────────┘
                                                          │
                                ┌─────────────────────────┴─────────────────────────┐
                                │                                                   │
                        ┌───────▼────────┐                              ┌──────────▼────────┐
                        │                │                              │                   │
                        │    MongoDB     │                              │      Redis        │
                        │  (Database)    │                              │     (Cache)       │
                        │                │                              │                   │
                        └────────────────┘                              └───────────────────┘
```

### Key Components

| Component | Technology | Purpose |
|-----------|------------|---------|
| Frontend | React + Vite | SPA with real-time updates |
| API Server | Express.js | RESTful API + WebSocket |
| Database | MongoDB | Primary data storage |
| Cache | Redis | Session store & caching |
| Proxy | Nginx | Load balancing & static serving |

## 🔧 Development

### Local Development

```bash
# Backend development
cd server
npm install
npm run dev

# Frontend development
cd client
npm install
npm run dev
```

### Environment Variables

Create `.env` file:

```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/betrade

# Security
JWT_SECRET=your-super-secret-jwt-key

# Server
PORT=5000
NODE_ENV=development
```

### API Documentation

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

#### Markets
- `GET /api/markets` - List markets with filtering
- `GET /api/markets/stats` - Market statistics
- `GET /api/markets/:id` - Get market details
- `GET /api/markets/:id/stats` - Live market stats
- `GET /api/markets/:id/orderbook` - Market order book

#### Betting
- `POST /api/bets` - Place a bet
- `GET /api/bets/my-bets` - User's betting history
- `POST /api/bets/:id/cancel` - Cancel unmatched bet
- `POST /api/bets/:id/cashout` - Cash out bet

#### Wallet
- `GET /api/wallet/summary` - Wallet overview
- `POST /api/wallet/deposit` - Deposit funds
- `POST /api/wallet/withdraw` - Withdraw funds

## 🚀 Production Deployment

### Docker Production Setup

```bash
# Use production compose file
docker-compose -f docker-compose.prod.yml up -d

# Scale backend instances
docker-compose -f docker-compose.prod.yml up -d --scale backend=3
```

### SSL/TLS Configuration

1. Update nginx configuration with your domain
2. Add SSL certificates
3. Enable HTTPS in docker-compose

### Performance Optimization

- Enable Redis caching
- Configure MongoDB indexes
- Use CDN for static assets
- Enable gzip compression
- Implement rate limiting

## 📱 Progressive Web App

The platform is PWA-ready with:
- Offline capability
- App manifest
- Service worker
- Push notifications support
- Responsive design

## 🔍 Monitoring

### Health Checks

```bash
# Backend health
curl http://localhost:5000/api/health

# Frontend health
curl http://localhost:3000/health
```

### Logging

- Backend logs: `docker-compose logs backend`
- Frontend logs: `docker-compose logs frontend`
- MongoDB logs: `docker-compose logs mongodb`

## 🛠️ Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running
   - Check connection string
   - Verify network connectivity

2. **Frontend API Calls Failing**
   - Check nginx proxy configuration
   - Verify backend is running
   - Check CORS settings

3. **WebSocket Connection Issues**
   - Ensure Socket.io is initialized
   - Check proxy WebSocket support
   - Verify client connection URL

### Reset Everything

```bash
# Stop all containers
docker-compose -f docker-compose.simple.yml down

# Remove volumes (warning: deletes all data)
docker-compose -f docker-compose.simple.yml down -v

# Fresh start
docker-compose -f docker-compose.simple.yml up -d
docker-compose -f docker-compose.simple.yml exec backend npm run seed
```

## 🎨 UI/UX Features

- **Modern Design**: Clean, professional interface
- **Dark Mode Support**: Easy on the eyes
- **Responsive Layout**: Works on all devices
- **Interactive Elements**: Smooth animations and transitions
- **Loading States**: Skeleton screens and spinners
- **Error Handling**: User-friendly error messages
- **Toast Notifications**: Non-intrusive alerts

## 🔐 Security Best Practices

- Passwords hashed with BCrypt
- JWT tokens with expiration
- Input validation and sanitization
- SQL injection prevention
- XSS protection
- CSRF tokens
- Rate limiting on API endpoints
- Secure headers with Helmet.js

## 📈 Future Enhancements

- [ ] Mobile applications (iOS/Android)
- [ ] Advanced charting with TradingView
- [ ] Social betting features
- [ ] AI-powered bet recommendations
- [ ] Blockchain integration
- [ ] Multi-language support
- [ ] Advanced analytics dashboard
- [ ] Automated testing suite

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.