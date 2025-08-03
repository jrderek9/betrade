const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Market = require('../models/Market');
const Bet = require('../models/Bet');
const Transaction = require('../models/Transaction');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/betrade';

// Configuration for massive data generation
const CONFIG = {
  TOTAL_EVENTS: 15000, // 15k events - manageable for demo
  MARKETS_PER_EVENT: 25, // 25 markets per event = 375k markets total
  USERS_COUNT: 3000,
  BETS_PER_USER: 30,
  BATCH_SIZE: 250, // Smaller batches for stability
};

// Event templates for different sports and categories
const EVENT_TEMPLATES = {
  football: [
    { name: 'Premier League', teams: ['Manchester United', 'Liverpool', 'Chelsea', 'Arsenal', 'Manchester City', 'Tottenham', 'Leicester', 'West Ham', 'Everton', 'Newcastle'] },
    { name: 'La Liga', teams: ['Real Madrid', 'Barcelona', 'Atletico Madrid', 'Sevilla', 'Valencia', 'Villarreal', 'Real Sociedad', 'Athletic Bilbao', 'Real Betis', 'Getafe'] },
    { name: 'Serie A', teams: ['Juventus', 'Inter Milan', 'AC Milan', 'Roma', 'Napoli', 'Lazio', 'Atalanta', 'Fiorentina', 'Torino', 'Sassuolo'] },
    { name: 'Bundesliga', teams: ['Bayern Munich', 'Borussia Dortmund', 'RB Leipzig', 'Bayer Leverkusen', 'Wolfsburg', 'Eintracht Frankfurt', 'Borussia Monchengladbach', 'Hoffenheim', 'Hertha Berlin', 'Schalke'] },
    { name: 'Champions League', teams: ['PSG', 'Ajax', 'Porto', 'Benfica', 'Shakhtar Donetsk', 'Red Bull Salzburg', 'Club Brugge', 'Dynamo Kyiv', 'Zenit', 'Olympiacos'] },
  ],
  basketball: [
    { name: 'NBA', teams: ['Lakers', 'Warriors', 'Nets', 'Bucks', 'Heat', 'Celtics', 'Suns', 'Jazz', 'Nuggets', 'Hawks'] },
    { name: 'EuroLeague', teams: ['Real Madrid', 'Barcelona', 'CSKA Moscow', 'Fenerbahce', 'Olympiacos', 'Maccabi Tel Aviv', 'Panathinaikos', 'Armani Milan', 'Anadolu Efes', 'Bayern Munich'] },
  ],
  tennis: [
    { name: 'Grand Slam', players: ['Djokovic', 'Nadal', 'Federer', 'Medvedev', 'Tsitsipas', 'Zverev', 'Thiem', 'Rublev', 'Berrettini', 'Ruud'] },
    { name: 'ATP Tour', players: ['Alcaraz', 'Sinner', 'Fritz', 'Hurkacz', 'Shapovalov', 'Auger-Aliassime', 'Norrie', 'Schwartzman', 'Bautista Agut', 'Khachanov'] },
  ],
  cricket: [
    { name: 'IPL', teams: ['Mumbai Indians', 'Chennai Super Kings', 'Royal Challengers Bangalore', 'Kolkata Knight Riders', 'Delhi Capitals', 'Rajasthan Royals', 'Punjab Kings', 'Sunrisers Hyderabad'] },
    { name: 'International', teams: ['India', 'Australia', 'England', 'New Zealand', 'Pakistan', 'South Africa', 'West Indies', 'Sri Lanka', 'Bangladesh', 'Afghanistan'] },
  ],
  esports: [
    { name: 'League of Legends', teams: ['T1', 'G2 Esports', 'Fnatic', 'Cloud9', 'TSM', 'Team Liquid', 'FPX', 'EDG', 'RNG', 'DWG'] },
    { name: 'CS:GO', teams: ['FaZe', 'NaVi', 'Astralis', 'Vitality', 'G2', 'NIP', 'Liquid', 'ENCE', 'Heroic', 'Furia'] },
  ],
  politics: [
    { name: 'Elections', options: ['Democratic Party', 'Republican Party', 'Labour Party', 'Conservative Party', 'Liberal Democrats', 'Green Party'] },
    { name: 'Referendums', options: ['Yes', 'No', 'Abstain'] },
  ],
  entertainment: [
    { name: 'Oscars', categories: ['Best Picture', 'Best Director', 'Best Actor', 'Best Actress', 'Best Supporting Actor', 'Best Supporting Actress'] },
    { name: 'Box Office', movies: ['Avatar 3', 'Marvel Phase 7', 'Star Wars Episode X', 'Jurassic World 4', 'Fast & Furious 11'] },
  ],
  crypto: [
    { name: 'Price Predictions', coins: ['Bitcoin', 'Ethereum', 'Binance Coin', 'Cardano', 'Solana', 'Polkadot', 'Avalanche', 'Chainlink', 'Polygon', 'Algorand'] },
  ],
  finance: [
    { name: 'Stock Market', indices: ['S&P 500', 'NASDAQ', 'Dow Jones', 'FTSE 100', 'DAX', 'CAC 40', 'Nikkei 225', 'Hang Seng', 'ASX 200', 'TSX'] },
  ],
};

// Market types for each event
const MARKET_TYPES = {
  football: [
    'Match Winner', 'Both Teams to Score', 'Over/Under 2.5 Goals', 'Correct Score', 'First Goalscorer',
    'Half Time Result', 'Half Time/Full Time', 'Total Goals', 'Asian Handicap', 'European Handicap',
    'Draw No Bet', 'Double Chance', 'Odd/Even Goals', 'Clean Sheet', 'Total Corners',
    'Total Cards', 'Player to Score', 'Time of First Goal', 'Winning Margin', 'Team Total Goals'
  ],
  basketball: [
    'Money Line', 'Point Spread', 'Total Points', 'First Quarter Winner', 'Half Time Winner',
    'Player Points', 'Player Rebounds', 'Player Assists', 'Team Total Points', 'Odd/Even Total',
    'Race to 20 Points', 'Highest Scoring Quarter', 'Triple Double', 'Double Double', 'Winning Margin'
  ],
  tennis: [
    'Match Winner', 'Set Betting', 'Total Games', 'Set Winner', 'Game Handicap',
    'Total Aces', 'First Set Winner', 'Break of Serve', 'Tie Break in Match', 'Straight Sets'
  ],
  default: [
    'Winner', 'Top 3 Finish', 'Head to Head', 'Handicap', 'Over/Under',
    'Yes/No', 'Multiple Choice', 'Exact Result', 'Range Betting', 'Special Bets'
  ]
};

// Helper functions
function getRandomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getRandomDecimal(min, max, decimals = 2) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function generateOdds() {
  const favorite = getRandomDecimal(1.2, 2.5);
  const underdog = getRandomDecimal(2.5, 10.0);
  const draw = getRandomDecimal(3.0, 4.5);
  return { favorite, underdog, draw };
}

function generateUsername(index) {
  const adjectives = ['Lucky', 'Smart', 'Pro', 'Expert', 'Master', 'Super', 'Mega', 'Ultra', 'Alpha', 'Beta'];
  const nouns = ['Bettor', 'Trader', 'Punter', 'Player', 'Gambler', 'Analyst', 'Predictor', 'Winner', 'Champion', 'Genius'];
  const timestamp = Date.now().toString().slice(-4);
  return `${getRandomElement(adjectives)}${getRandomElement(nouns)}${index}_${timestamp}`;
}

function generateEventDate() {
  const now = new Date();
  const daysAhead = getRandomNumber(-7, 30); // Events from 7 days ago to 30 days in future
  const hoursAhead = getRandomNumber(0, 23);
  const minutesAhead = getRandomNumber(0, 59);
  
  const eventDate = new Date(now);
  eventDate.setDate(eventDate.getDate() + daysAhead);
  eventDate.setHours(hoursAhead, minutesAhead, 0, 0);
  
  return eventDate;
}

async function createUsers(count) {
  console.log(`Creating ${count} users...`);
  const users = [];
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  for (let i = 0; i < count; i++) {
    const username = generateUsername(i);
    const user = {
      username,
      email: `${username.toLowerCase()}@betrade.com`,
      password: hashedPassword,
      role: i < 10 ? 'admin' : 'user', // First 10 users are admins
      balance: getRandomNumber(100, 50000),
      balances: {
        USD: getRandomNumber(100, 50000),
        EUR: getRandomNumber(85, 42500),
        GBP: getRandomNumber(75, 37500),
        BTC: getRandomDecimal(0.001, 2.0, 6),
        ETH: getRandomDecimal(0.01, 50.0, 6),
      },
      isActive: true,
      isVerified: Math.random() > 0.2,
      preferences: {
        notifications: Math.random() > 0.3,
        twoFactorAuth: Math.random() > 0.8,
        theme: getRandomElement(['light', 'dark']),
        language: getRandomElement(['en', 'es', 'fr', 'de', 'pt']),
        odds: getRandomElement(['decimal', 'fractional', 'american']),
        stake: getRandomElement(['USD', 'EUR', 'GBP']),
      },
      stats: {
        totalBets: getRandomNumber(0, 1000),
        totalWins: getRandomNumber(0, 500),
        totalLosses: getRandomNumber(0, 500),
        totalStaked: getRandomNumber(1000, 100000),
        totalWon: getRandomNumber(500, 150000),
        winRate: getRandomDecimal(0.3, 0.7),
        avgOdds: getRandomDecimal(1.8, 3.5),
        favoriteCategory: getRandomElement(['sports', 'politics', 'crypto', 'entertainment', 'finance']),
      },
      createdAt: new Date(Date.now() - getRandomNumber(0, 365) * 24 * 60 * 60 * 1000),
    };
    users.push(user);
    
    if (users.length >= CONFIG.BATCH_SIZE) {
      await User.insertMany(users);
      console.log(`Inserted ${i + 1} users...`);
      users.length = 0;
    }
  }
  
  if (users.length > 0) {
    await User.insertMany(users);
  }
  
  console.log(`✅ Created ${count} users`);
  return await User.find().limit(count);
}

async function createEventsAndMarkets(adminUser, allUsers) {
  console.log(`Creating ${CONFIG.TOTAL_EVENTS} events with ${CONFIG.MARKETS_PER_EVENT} markets each...`);
  
  let eventCount = 0;
  let marketCount = 0;
  const categories = Object.keys(EVENT_TEMPLATES);
  const markets = [];
  
  for (let i = 0; i < CONFIG.TOTAL_EVENTS; i++) {
    const category = getRandomElement(categories);
    const template = EVENT_TEMPLATES[category];
    const eventTemplate = getRandomElement(template);
    const eventDate = generateEventDate();
    const isLive = eventDate < new Date() && eventDate > new Date(Date.now() - 2 * 60 * 60 * 1000);
    
    // Create markets for this event
    const marketTypes = MARKET_TYPES[category] || MARKET_TYPES.default;
    
    // Generate event-specific data
    let eventTitle = '';
    let participants = [];
    
    switch (category) {
      case 'football':
      case 'basketball':
      case 'cricket':
        const team1 = getRandomElement(eventTemplate.teams);
        const team2 = getRandomElement(eventTemplate.teams.filter(t => t !== team1));
        eventTitle = `${team1} vs ${team2}`;
        participants = [team1, team2];
        break;
      case 'tennis':
        const player1 = getRandomElement(eventTemplate.players);
        const player2 = getRandomElement(eventTemplate.players.filter(p => p !== player1));
        eventTitle = `${player1} vs ${player2}`;
        participants = [player1, player2];
        break;
      case 'esports':
        const esTeam1 = getRandomElement(eventTemplate.teams);
        const esTeam2 = getRandomElement(eventTemplate.teams.filter(t => t !== esTeam1));
        eventTitle = `${esTeam1} vs ${esTeam2}`;
        participants = [esTeam1, esTeam2];
        break;
      case 'politics':
        eventTitle = `${eventTemplate.name} ${new Date().getFullYear() + getRandomNumber(0, 2)}`;
        participants = eventTemplate.options;
        break;
      case 'entertainment':
        eventTitle = `${eventTemplate.name} ${new Date().getFullYear() + 1}`;
        participants = eventTemplate.categories || eventTemplate.movies || ['Option A', 'Option B'];
        break;
      case 'crypto':
        const coin = getRandomElement(eventTemplate.coins);
        const priceTarget = getRandomNumber(10000, 100000);
        eventTitle = `${coin} to reach $${priceTarget}`;
        participants = ['Yes', 'No'];
        break;
      case 'finance':
        const index = getRandomElement(eventTemplate.indices);
        const points = getRandomNumber(1000, 50000);
        eventTitle = `${index} to close above ${points} points`;
        participants = ['Yes', 'No'];
        break;
    }
    
    // Create multiple markets for this event
    for (let j = 0; j < CONFIG.MARKETS_PER_EVENT; j++) {
      const marketType = marketTypes[j % marketTypes.length];
      const odds = generateOdds();
      
      const market = {
        title: `${eventTitle} - ${marketType}`,
        description: `${marketType} market for ${eventTitle} in ${eventTemplate.name}`,
        category: category === 'football' || category === 'basketball' || category === 'tennis' || category === 'cricket' || category === 'esports' ? 'sports' : category,
        event: eventTitle,
        competition: eventTemplate.name,
        status: isLive ? 'active' : (eventDate < new Date() ? 'settled' : 'pending'),
        outcomes: [],
        startTime: eventDate,
        endTime: new Date(eventDate.getTime() + 2 * 60 * 60 * 1000),
        totalVolume: getRandomNumber(1000, 1000000),
        totalMatched: 0,
        commission: 0.02,
        createdBy: adminUser._id,
        metadata: {
          sport: category,
          competition: eventTemplate.name,
          eventId: `EVT-${i}-${j}`,
          marketIndex: j,
        },
        tags: [category, eventTemplate.name, marketType],
        rules: `Standard ${category} betting rules apply. Market will be settled based on official results.`,
      };
      
      // Generate outcomes based on market type
      if (marketType === 'Match Winner' || marketType === 'Money Line' || marketType === 'Winner') {
        market.outcomes = participants.map((participant, idx) => ({
          id: participant.toLowerCase().replace(/\s+/g, '-'),
          name: participant,
          odds: {
            back: idx === 0 ? odds.favorite : odds.underdog,
            lay: idx === 0 ? odds.favorite + 0.1 : odds.underdog + 0.1,
          },
          volume: getRandomNumber(100, 50000),
          winner: market.status === 'settled' ? (Math.random() > 0.5 && idx === 0) : false,
        }));
        
        if (category === 'football') {
          market.outcomes.push({
            id: 'draw',
            name: 'Draw',
            odds: { back: odds.draw, lay: odds.draw + 0.1 },
            volume: getRandomNumber(100, 30000),
            winner: false,
          });
        }
      } else if (marketType.includes('Over/Under') || marketType.includes('Total')) {
        const value = marketType.includes('Goals') ? 2.5 : marketType.includes('Points') ? 180.5 : 40.5;
        market.outcomes = [
          {
            id: 'over',
            name: `Over ${value}`,
            odds: { back: getRandomDecimal(1.8, 2.1), lay: getRandomDecimal(1.85, 2.15) },
            volume: getRandomNumber(100, 40000),
            winner: market.status === 'settled' ? Math.random() > 0.5 : false,
          },
          {
            id: 'under',
            name: `Under ${value}`,
            odds: { back: getRandomDecimal(1.8, 2.1), lay: getRandomDecimal(1.85, 2.15) },
            volume: getRandomNumber(100, 40000),
            winner: market.status === 'settled' ? Math.random() > 0.5 : false,
          },
        ];
      } else if (marketType === 'Both Teams to Score' || marketType.includes('Yes/No')) {
        market.outcomes = [
          {
            id: 'yes',
            name: 'Yes',
            odds: { back: getRandomDecimal(1.6, 2.2), lay: getRandomDecimal(1.65, 2.25) },
            volume: getRandomNumber(100, 35000),
            winner: market.status === 'settled' ? Math.random() > 0.5 : false,
          },
          {
            id: 'no',
            name: 'No',
            odds: { back: getRandomDecimal(1.6, 2.2), lay: getRandomDecimal(1.65, 2.25) },
            volume: getRandomNumber(100, 35000),
            winner: market.status === 'settled' ? Math.random() > 0.5 : false,
          },
        ];
      } else {
        // Generic outcomes for other market types
        const numOutcomes = getRandomNumber(2, 6);
        for (let k = 0; k < numOutcomes; k++) {
          market.outcomes.push({
            id: `option-${k}`,
            name: `Option ${k + 1}`,
            odds: { 
              back: getRandomDecimal(1.5, 10.0), 
              lay: getRandomDecimal(1.55, 10.5) 
            },
            volume: getRandomNumber(100, 20000),
            winner: market.status === 'settled' && k === 0,
          });
        }
      }
      
      // Calculate matched amount
      market.totalMatched = Math.floor(market.totalVolume * getRandomDecimal(0.6, 0.95));
      
      // Set settled date if market is settled
      if (market.status === 'settled') {
        market.settledAt = new Date(market.endTime.getTime() + getRandomNumber(5, 30) * 60 * 1000);
      }
      
      markets.push(market);
    }
    
    // Update counters
    marketCount += CONFIG.MARKETS_PER_EVENT;
    eventCount++;
    
    // Insert markets in batches
    if (markets.length >= CONFIG.BATCH_SIZE || i === CONFIG.TOTAL_EVENTS - 1) {
      await Market.insertMany(markets);
      console.log(`Created ${eventCount} events, ${marketCount} markets...`);
      markets.length = 0;
    }
  }
  
  console.log(`✅ Created ${eventCount} events with ${marketCount} total markets`);
  return await Market.find().limit(1000); // Return sample for bet creation
}

async function createBets(users, markets) {
  console.log('Creating bets and transactions...');
  
  let betCount = 0;
  let transactionCount = 0;
  const betTypes = ['back', 'lay'];
  const bets = [];
  const transactions = [];
  
  for (const user of users) {
    const userBetCount = getRandomNumber(10, CONFIG.BETS_PER_USER);
    
    for (let i = 0; i < userBetCount; i++) {
      const market = getRandomElement(markets);
      const outcome = getRandomElement(market.outcomes);
      const betType = getRandomElement(betTypes);
      const stake = getRandomNumber(10, Math.min(1000, user.balance * 0.1));
      const odds = betType === 'back' ? outcome.odds.back : outcome.odds.lay;
      
      let status = 'pending';
      if (market.status === 'active') {
        status = Math.random() > 0.3 ? 'matched' : 'pending';
      } else if (market.status === 'settled') {
        status = outcome.winner ? 'won' : 'lost';
      }
      
      const bet = {
        user: user._id,
        market: market._id,
        outcomeId: outcome.id,
        type: betType,
        stake: stake,
        odds: odds,
        potentialWin: betType === 'back' ? stake * (odds - 1) : stake,
        potentialLiability: betType === 'lay' ? stake * (odds - 1) : stake,
        status: status,
        matched: status !== 'pending' ? stake : 0,
        unmatched: status === 'pending' ? stake : 0,
        placedAt: new Date(Date.now() - getRandomNumber(0, 30) * 24 * 60 * 60 * 1000),
        matchedAt: status !== 'pending' ? new Date() : null,
        settledAt: market.status === 'settled' ? market.settledAt : null,
        commission: market.commission,
        netWin: status === 'won' ? (betType === 'back' ? stake * (odds - 1) : stake) * (1 - market.commission) : 0,
        metadata: {
          ip: `192.168.1.${getRandomNumber(1, 255)}`,
          userAgent: 'Mozilla/5.0',
          device: getRandomElement(['desktop', 'mobile', 'tablet']),
        },
      };
      
      bets.push(bet);
      
      // Create transaction for matched/settled bets
      if (status !== 'pending') {
        const transactionType = status === 'won' ? 'bet-won' : 'bet-placed';
        const amount = status === 'won' ? bet.netWin : -stake;
        
        const transaction = {
          user: user._id,
          type: transactionType,
          amount: amount,
          balanceBefore: user.balance,
          balanceAfter: user.balance + amount,
          reference: `BET-${Date.now()}-${i}`,
          relatedBet: bet._id,
          relatedMarket: market._id,
          status: 'completed',
          createdAt: bet.placedAt,
          metadata: {
            betType: betType,
            odds: odds,
            stake: stake,
            outcome: outcome.name,
          },
        };
        
        transactions.push(transaction);
        user.balance = transaction.balanceAfter;
      }
    }
    
    // Insert bets and transactions in batches
    if (bets.length >= CONFIG.BATCH_SIZE) {
      const insertedBets = await Bet.insertMany(bets);
      
      // Update transaction references with actual bet IDs
      transactions.forEach((tx, idx) => {
        if (tx.relatedBet) {
          tx.relatedBet = insertedBets[idx]._id;
        }
      });
      
      await Transaction.insertMany(transactions);
      await User.updateOne({ _id: user._id }, { balance: user.balance });
      
      betCount += bets.length;
      transactionCount += transactions.length;
      console.log(`Created ${betCount} bets, ${transactionCount} transactions...`);
      
      bets.length = 0;
      transactions.length = 0;
    }
  }
  
  // Final batch
  if (bets.length > 0) {
    const insertedBets = await Bet.insertMany(bets);
    
    transactions.forEach((tx, idx) => {
      if (tx.relatedBet) {
        tx.relatedBet = insertedBets[idx]._id;
      }
    });
    
    await Transaction.insertMany(transactions);
    betCount += bets.length;
    transactionCount += transactions.length;
  }
  
  console.log(`✅ Created ${betCount} bets and ${transactionCount} transactions`);
}

async function createAdditionalTransactions(users) {
  console.log('Creating additional transactions (deposits, withdrawals)...');
  
  const transactions = [];
  let count = 0;
  
  for (const user of users) {
    // Create deposit history
    const depositCount = getRandomNumber(1, 10);
    for (let i = 0; i < depositCount; i++) {
      const amount = getRandomNumber(100, 5000);
      const transaction = {
        user: user._id,
        type: 'deposit',
        amount: amount,
        balanceBefore: user.balance - amount,
        balanceAfter: user.balance,
        reference: `DEP-${Date.now()}-${count++}`,
        status: 'completed',
        createdAt: new Date(Date.now() - getRandomNumber(0, 365) * 24 * 60 * 60 * 1000),
        metadata: {
          method: getRandomElement(['credit_card', 'bank_transfer', 'crypto', 'paypal']),
          currency: getRandomElement(['USD', 'EUR', 'GBP']),
        },
      };
      transactions.push(transaction);
    }
    
    // Create withdrawal history
    const withdrawalCount = getRandomNumber(0, 3);
    for (let i = 0; i < withdrawalCount; i++) {
      const amount = getRandomNumber(50, Math.min(2000, user.balance * 0.5));
      const transaction = {
        user: user._id,
        type: 'withdrawal',
        amount: -amount,
        balanceBefore: user.balance + amount,
        balanceAfter: user.balance,
        reference: `WTH-${Date.now()}-${count++}`,
        status: 'completed',
        createdAt: new Date(Date.now() - getRandomNumber(0, 180) * 24 * 60 * 60 * 1000),
        metadata: {
          method: getRandomElement(['bank_transfer', 'crypto', 'paypal']),
          currency: getRandomElement(['USD', 'EUR', 'GBP']),
          processingTime: getRandomNumber(1, 72),
        },
      };
      transactions.push(transaction);
    }
    
    // Insert in batches
    if (transactions.length >= CONFIG.BATCH_SIZE) {
      await Transaction.insertMany(transactions);
      console.log(`Created ${transactions.length} additional transactions...`);
      transactions.length = 0;
    }
  }
  
  // Final batch
  if (transactions.length > 0) {
    await Transaction.insertMany(transactions);
  }
  
  console.log('✅ Created additional transactions');
}

async function generateDashboardStats() {
  console.log('Generating dashboard statistics...');
  
  const stats = {
    totalUsers: await User.countDocuments(),
    activeUsers: await User.countDocuments({ isActive: true }),
    verifiedUsers: await User.countDocuments({ isVerified: true }),
    totalMarkets: await Market.countDocuments(),
    activeMarkets: await Market.countDocuments({ status: 'active' }),
    settledMarkets: await Market.countDocuments({ status: 'settled' }),
    totalBets: await Bet.countDocuments(),
    matchedBets: await Bet.countDocuments({ status: 'matched' }),
    totalVolume: await Market.aggregate([
      { $group: { _id: null, total: { $sum: '$totalVolume' } } }
    ]),
    totalRevenue: await Transaction.aggregate([
      { $match: { type: 'commission' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]),
    popularCategories: await Market.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 }, volume: { $sum: '$totalVolume' } } },
      { $sort: { volume: -1 } },
      { $limit: 5 }
    ]),
    topUsers: await Bet.aggregate([
      { $match: { status: 'won' } },
      { $group: { _id: '$user', totalWon: { $sum: '$netWin' }, betCount: { $sum: 1 } } },
      { $sort: { totalWon: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { username: '$user.username', totalWon: 1, betCount: 1 } }
    ]),
  };
  
  console.log('\n📊 Platform Statistics:');
  console.log(`- Total Users: ${stats.totalUsers.toLocaleString()}`);
  console.log(`- Active Users: ${stats.activeUsers.toLocaleString()}`);
  console.log(`- Verified Users: ${stats.verifiedUsers.toLocaleString()}`);
  console.log(`- Total Markets: ${stats.totalMarkets.toLocaleString()}`);
  console.log(`- Active Markets: ${stats.activeMarkets.toLocaleString()}`);
  console.log(`- Settled Markets: ${stats.settledMarkets.toLocaleString()}`);
  console.log(`- Total Bets: ${stats.totalBets.toLocaleString()}`);
  console.log(`- Matched Bets: ${stats.matchedBets.toLocaleString()}`);
  console.log(`- Total Volume: $${(stats.totalVolume[0]?.total || 0).toLocaleString()}`);
  console.log(`- Total Revenue: $${(stats.totalRevenue[0]?.total || 0).toLocaleString()}`);
  
  console.log('\n📈 Popular Categories:');
  stats.popularCategories.forEach(cat => {
    console.log(`  - ${cat._id}: ${cat.count.toLocaleString()} markets, $${cat.volume.toLocaleString()} volume`);
  });
  
  console.log('\n🏆 Top 10 Winners:');
  stats.topUsers.forEach((user, idx) => {
    console.log(`  ${idx + 1}. ${user.username}: $${user.totalWon.toFixed(2)} (${user.betCount} winning bets)`);
  });
  
  return stats;
}

async function seedMassiveData() {
  try {
    console.log('🚀 Starting massive data seeding...');
    console.log(`Target: ${CONFIG.TOTAL_EVENTS.toLocaleString()} events, ${(CONFIG.TOTAL_EVENTS * CONFIG.MARKETS_PER_EVENT).toLocaleString()} markets`);
    
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    // Clear existing data (except admin user)
    console.log('🧹 Clearing existing data...');
    await Market.deleteMany({});
    await Bet.deleteMany({});
    await Transaction.deleteMany({});
    await User.deleteMany({ role: { $ne: 'admin' } });
    
    // Get admin user
    const adminUser = await User.findOne({ email: 'admin@betrade.com' });
    if (!adminUser) {
      throw new Error('Admin user not found. Please ensure admin user exists.');
    }
    
    // Create users
    const users = await createUsers(CONFIG.USERS_COUNT);
    
    // Create events and markets
    const sampleMarkets = await createEventsAndMarkets(adminUser, users);
    
    // Create bets and transactions
    await createBets(users.slice(0, 1000), sampleMarkets); // Use first 1000 users for bets
    
    // Create additional transactions
    await createAdditionalTransactions(users.slice(0, 500)); // Use first 500 users
    
    // Generate and display statistics
    const stats = await generateDashboardStats();
    
    console.log('\n✅ Massive data seeding completed successfully!');
    console.log('🎉 Your Betrade platform is now populated with realistic demo data');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

// Run the seeder
seedMassiveData();