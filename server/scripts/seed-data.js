const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Market = require('../models/Market');
const Bet = require('../models/Bet');
const Transaction = require('../models/Transaction');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/betrade';

// Seed data categories
// Valid categories from the schema
const CATEGORIES = ['sports', 'politics', 'entertainment', 'crypto', 'finance', 'other'];

// Market templates
const marketTemplates = {
  sports: [
    {
      titleTemplate: '{team1} vs {team2} - {competition}',
      descriptionTemplate: 'Who will win the match between {team1} and {team2} in {competition}?',
      outcomes: ['team1', 'Draw', 'team2'],
      duration: 90 * 60 * 1000, // 90 minutes
    },
    {
      titleTemplate: '{team1} vs {team2} - Over/Under {goals} Goals',
      descriptionTemplate: 'Will the total goals be over or under {goals} in the match?',
      outcomes: ['Over', 'Under'],
      duration: 90 * 60 * 1000,
    },
    {
      titleTemplate: '{player} to Score First - {match}',
      descriptionTemplate: 'Will {player} score the first goal in {match}?',
      outcomes: ['Yes', 'No'],
      duration: 90 * 60 * 1000,
    },
  ],
  politics: [
    {
      titleTemplate: '{candidate} to Win {election}',
      descriptionTemplate: 'Will {candidate} win the {election}?',
      outcomes: ['Yes', 'No'],
      duration: 30 * 24 * 60 * 60 * 1000, // 30 days
    },
    {
      titleTemplate: '{party} Majority in {election}',
      descriptionTemplate: 'Will {party} win a majority in {election}?',
      outcomes: ['Yes', 'No'],
      duration: 30 * 24 * 60 * 60 * 1000,
    },
  ],
  crypto: [
    {
      titleTemplate: '{crypto} to Reach ${price} by {date}',
      descriptionTemplate: 'Will {crypto} reach ${price} by {date}?',
      outcomes: ['Yes', 'No'],
      duration: 7 * 24 * 60 * 60 * 1000, // 7 days
    },
    {
      titleTemplate: '{crypto} Market Cap Dominance Above {percent}%',
      descriptionTemplate: 'Will {crypto} maintain market cap dominance above {percent}% this week?',
      outcomes: ['Yes', 'No'],
      duration: 7 * 24 * 60 * 60 * 1000,
    },
  ],
  entertainment: [
    {
      titleTemplate: '{movie} Box Office Over ${amount}M Opening Weekend',
      descriptionTemplate: 'Will {movie} gross over ${amount} million in its opening weekend?',
      outcomes: ['Yes', 'No'],
      duration: 3 * 24 * 60 * 60 * 1000, // 3 days
    },
    {
      titleTemplate: '{artist} to Win {award}',
      descriptionTemplate: 'Will {artist} win {award}?',
      outcomes: ['Yes', 'No'],
      duration: 1 * 24 * 60 * 60 * 1000, // 1 day
    },
  ],
  finance: [
    {
      titleTemplate: '{index} to Close Above {points} Points',
      descriptionTemplate: 'Will {index} close above {points} points today?',
      outcomes: ['Yes', 'No'],
      duration: 8 * 60 * 60 * 1000, // 8 hours
    },
    {
      titleTemplate: '{commodity} Price Above ${price} by {date}',
      descriptionTemplate: 'Will {commodity} price be above ${price} by {date}?',
      outcomes: ['Yes', 'No'],
      duration: 24 * 60 * 60 * 1000, // 24 hours
    },
  ],
};

// Sample data for generation
const sampleData = {
  sports: {
    teams: ['Manchester United', 'Liverpool', 'Real Madrid', 'Barcelona', 'Bayern Munich', 'PSG', 'Juventus', 'Chelsea', 'Arsenal', 'Manchester City'],
    players: ['Cristiano Ronaldo', 'Lionel Messi', 'Kylian Mbappé', 'Erling Haaland', 'Mohamed Salah'],
    competitions: ['Premier League', 'Champions League', 'La Liga', 'Serie A', 'World Cup Qualifier'],
  },
  politics: {
    candidates: ['John Smith', 'Jane Doe', 'Robert Johnson', 'Maria Garcia', 'David Chen'],
    parties: ['Democratic Party', 'Republican Party', 'Labour Party', 'Conservative Party', 'Green Party'],
    elections: ['2024 Presidential Election', '2024 Congressional Elections', '2024 Senate Race', 'Mayor Election'],
  },
  crypto: {
    currencies: ['Bitcoin', 'Ethereum', 'Solana', 'Cardano', 'Polygon', 'Avalanche'],
    prices: [50000, 3000, 100, 1, 2, 50],
    percentages: [40, 20, 5, 3, 2, 1],
  },
  entertainment: {
    movies: ['Avatar 3', 'Marvel Phase 6', 'Dune Part 3', 'Star Wars Episode X', 'The Batman 2'],
    artists: ['Taylor Swift', 'Drake', 'Beyoncé', 'Ed Sheeran', 'Billie Eilish'],
    awards: ['Grammy Award', 'Oscar', 'Emmy Award', 'Golden Globe', 'BAFTA'],
    amounts: [100, 200, 300, 400, 500],
  },
  finance: {
    indices: ['S&P 500', 'NASDAQ', 'Dow Jones', 'FTSE 100', 'DAX'],
    commodities: ['Gold', 'Oil', 'Silver', 'Natural Gas', 'Copper'],
    points: [4500, 15000, 35000, 7500, 16000],
    prices: [2000, 80, 25, 3, 4],
  },
};

// Helper functions
function getRandomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomPrice() {
  return parseFloat((1.1 + Math.random() * 8.9).toFixed(2));
}

function getRandomVolume() {
  return Math.floor(100 + Math.random() * 9900);
}

function generateMarketData(category, template, data) {
  const market = {};
  
  // Fill in the template
  let title = template.titleTemplate;
  let description = template.descriptionTemplate;
  
  // Replace placeholders
  const replacements = {};
  
  switch (category) {
    case 'sports':
      replacements.team1 = getRandomElement(data.sports.teams);
      replacements.team2 = getRandomElement(data.sports.teams.filter(t => t !== replacements.team1));
      replacements.competition = getRandomElement(data.sports.competitions);
      replacements.player = getRandomElement(data.sports.players);
      replacements.match = `${replacements.team1} vs ${replacements.team2}`;
      replacements.goals = getRandomElement([1.5, 2.5, 3.5, 4.5]);
      break;
      
    case 'politics':
      replacements.candidate = getRandomElement(data.politics.candidates);
      replacements.party = getRandomElement(data.politics.parties);
      replacements.election = getRandomElement(data.politics.elections);
      break;
      
    case 'crypto':
      const cryptoIndex = Math.floor(Math.random() * data.crypto.currencies.length);
      replacements.crypto = data.crypto.currencies[cryptoIndex];
      replacements.price = data.crypto.prices[cryptoIndex] * (0.8 + Math.random() * 0.4);
      replacements.percent = getRandomElement(data.crypto.percentages);
      replacements.date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString();
      break;
      
    case 'entertainment':
      replacements.movie = getRandomElement(data.entertainment.movies);
      replacements.artist = getRandomElement(data.entertainment.artists);
      replacements.award = getRandomElement(data.entertainment.awards);
      replacements.amount = getRandomElement(data.entertainment.amounts);
      break;
      
    case 'finance':
      const indexIdx = Math.floor(Math.random() * data.finance.indices.length);
      replacements.index = data.finance.indices[indexIdx];
      replacements.points = data.finance.points[indexIdx] * (0.95 + Math.random() * 0.1);
      replacements.commodity = getRandomElement(data.finance.commodities);
      replacements.price = getRandomElement(data.finance.prices);
      replacements.date = new Date(Date.now() + 24 * 60 * 60 * 1000).toLocaleDateString();
      break;
  }
  
  // Replace all placeholders
  for (const [key, value] of Object.entries(replacements)) {
    title = title.replace(new RegExp(`{${key}}`, 'g'), value);
    description = description.replace(new RegExp(`{${key}}`, 'g'), value);
  }
  
  market.title = title;
  market.description = description;
  market.category = category;
  market.outcomes = template.outcomes.map(outcome => {
    let outcomeName = outcome;
    // Replace team placeholders in outcomes
    if (outcome === 'team1' && replacements.team1) outcomeName = replacements.team1;
    if (outcome === 'team2' && replacements.team2) outcomeName = replacements.team2;
    
    const backPrice = getRandomPrice();
    const layPrice = backPrice + (0.02 + Math.random() * 0.08);
    
    return {
      id: outcomeName.toLowerCase().replace(/\s+/g, '-'),
      name: outcomeName,
      odds: {
        back: parseFloat(backPrice.toFixed(2)),
        lay: parseFloat(layPrice.toFixed(2))
      },
      volume: getRandomVolume(),
      winner: false
    };
  });
  
  const now = new Date();
  const startOffset = Math.random() < 0.7 ? Math.random() * 2 * 60 * 60 * 1000 : -Math.random() * 30 * 60 * 1000; // 70% start in next 2 hours, 30% already started
  market.startTime = new Date(now.getTime() + startOffset);
  market.endTime = new Date(market.startTime.getTime() + template.duration);
  market.status = startOffset < 0 ? 'active' : 'pending';
  market.totalVolume = Math.floor(1000 + Math.random() * 99000);
  market.totalMatched = Math.floor(market.totalVolume * 0.7);
  
  // Commission
  market.commission = 0.02; // 2%
  
  return market;
}

async function createUsers() {
  const users = [];
  
  // Create some test users
  const userData = [
    { username: 'trader1', email: 'trader1@betrade.com', role: 'user', balance: 5000 },
    { username: 'trader2', email: 'trader2@betrade.com', role: 'user', balance: 10000 },
    { username: 'whale', email: 'whale@betrade.com', role: 'user', balance: 100000 },
    { username: 'analyst', email: 'analyst@betrade.com', role: 'user', balance: 25000 },
    { username: 'casual', email: 'casual@betrade.com', role: 'user', balance: 1000 },
  ];
  
  for (const data of userData) {
    const hashedPassword = await bcrypt.hash('password123', 10);
    const user = await User.create({
      ...data,
      password: hashedPassword,
      isActive: true,
      preferences: {
        notifications: true,
        twoFactorAuth: false,
        theme: 'light',
        language: 'en',
        odds: 'decimal',
        stake: 'USD',
      },
    });
    users.push(user);
  }
  
  return users;
}

async function createMarkets(adminUser) {
  const markets = [];
  const categories = ['sports', 'politics', 'crypto', 'entertainment', 'finance'];
  
  // Create 50-100 markets across different categories
  const totalMarkets = 75;
  
  for (let i = 0; i < totalMarkets; i++) {
    const category = getRandomElement(categories);
    const templates = marketTemplates[category];
    const template = getRandomElement(templates);
    
    const marketData = generateMarketData(category, template, sampleData);
    marketData.createdBy = adminUser._id;
    const market = await Market.create(marketData);
    markets.push(market);
  }
  
  return markets;
}

async function createBets(users, markets) {
  const bets = [];
  const betTypes = ['back', 'lay'];
  
  // Create 200-500 bets
  const totalBets = 350;
  
  for (let i = 0; i < totalBets; i++) {
    const user = getRandomElement(users);
    const market = getRandomElement(markets);
    const outcome = getRandomElement(market.outcomes);
    const betType = getRandomElement(betTypes);
    
    // Get user current balance to ensure they don't bet more than they have
    const currentUser = await User.findById(user._id);
    const maxStake = Math.min(currentUser.balance * 0.2, 990); // Max 20% of balance or $990
    if (maxStake < 10) continue; // Skip if user doesn't have enough balance
    
    const stake = Math.floor(10 + Math.random() * (maxStake - 10));
    const odds = betType === 'back' ? outcome.odds.back : outcome.odds.lay;
    
    // Determine bet status based on market status
    let status = 'pending';
    if (market.status === 'active' && Math.random() > 0.3) {
      status = 'matched';
    }
    if (market.status === 'settled' || (market.status === 'active' && Math.random() > 0.8)) {
      status = getRandomElement(['won', 'lost', 'void']);
    }
    
    const bet = await Bet.create({
      user: user._id,
      market: market._id,
      outcomeId: outcome.id,
      type: betType,
      stake,
      odds,
      potentialWin: betType === 'back' ? stake * (odds - 1) : stake,
      potentialLiability: betType === 'lay' ? stake * (odds - 1) : stake,
      status,
      matched: status === 'matched' ? stake : 0,
      unmatched: status === 'pending' ? stake : 0,
      placedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Random time in last 7 days
    });
    
    bets.push(bet);
    
    // Create a transaction for matched/settled bets
    if (status !== 'pending') {
      const transactionType = status === 'won' ? 'bet-won' : 'bet-placed';
      const transactionAmount = status === 'won' ? stake * (odds - 1) : -stake;
      
      const balanceBefore = currentUser.balance;
      const balanceAfter = balanceBefore + transactionAmount;
      
      await Transaction.create({
        user: user._id,
        type: transactionType,
        amount: transactionAmount,
        balanceBefore,
        balanceAfter,
        reference: `BET-${bet._id}`,
        relatedBet: bet._id,
        relatedMarket: market._id,
        status: 'completed',
      });
      
      // Update user balance
      currentUser.balance = balanceAfter;
      await currentUser.save();
    }
  }
  
  return bets;
}

async function updateMarketStats(markets) {
  for (const market of markets) {
    const bets = await Bet.find({ market: market._id });
    
    let totalVolume = 0;
    let totalMatched = 0;
    
    for (const bet of bets) {
      totalVolume += bet.stake;
      if (bet.status === 'matched' || bet.status === 'won' || bet.status === 'lost') {
        totalMatched += bet.stake;
      }
    }
    
    market.totalVolume = totalVolume;
    market.totalMatched = totalMatched;
    
    await market.save();
  }
}

async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');
    
    // Clear existing data (except admin user)
    console.log('Clearing existing data...');
    await Market.deleteMany({});
    await Bet.deleteMany({});
    await Transaction.deleteMany({ reference: { $regex: /^BET-/ } });
    await User.deleteMany({ role: 'user' });
    
    // Create users
    console.log('Creating users...');
    const users = await createUsers();
    console.log(`Created ${users.length} users`);
    
    // Get admin user
    const adminUser = await User.findOne({ username: 'admin' });
    if (!adminUser) {
      throw new Error('Admin user not found. Please ensure admin user exists.');
    }
    
    // Create markets
    console.log('Creating markets...');
    const markets = await createMarkets(adminUser);
    console.log(`Created ${markets.length} markets`);
    
    // Create bets
    console.log('Creating bets...');
    const bets = await createBets(users, markets);
    console.log(`Created ${bets.length} bets`);
    
    // Update market statistics
    console.log('Updating market statistics...');
    await updateMarketStats(markets);
    
    console.log('Seed data created successfully!');
    
    // Print some stats
    const activeMarkets = await Market.countDocuments({ status: 'active' });
    const pendingMarkets = await Market.countDocuments({ status: 'pending' });
    const totalVolume = await Market.aggregate([
      { $group: { _id: null, total: { $sum: '$totalVolume' } } }
    ]);
    
    console.log('\nDatabase Statistics:');
    console.log(`- Total Users: ${users.length + 1} (including admin)`);
    console.log(`- Total Markets: ${markets.length}`);
    console.log(`- Active Markets: ${activeMarkets}`);
    console.log(`- Pending Markets: ${pendingMarkets}`);
    console.log(`- Total Bets: ${bets.length}`);
    console.log(`- Total Volume: $${totalVolume[0]?.total || 0}`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

// Run the seeder
seedDatabase();