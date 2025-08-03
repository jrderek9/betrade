const mongoose = require('mongoose');
const Market = require('../models/Market');
const LiveData = require('../models/LiveData');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://mongodb-primary:27017/betrade';

// Helper functions
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getRandomTeamNames(title) {
  // Extract team names from the title if possible
  const vsMatch = title.match(/(.+?)\s+vs\s+(.+?)(\s+-\s+|$)/i);
  if (vsMatch) {
    return {
      home: vsMatch[1].trim(),
      away: vsMatch[2].trim()
    };
  }
  
  // Fallback to generic names
  const teams = [
    'Manchester United', 'Liverpool', 'Chelsea', 'Arsenal', 'Real Madrid', 'Barcelona',
    'Bayern Munich', 'PSG', 'Juventus', 'AC Milan', 'Inter Milan', 'Atletico Madrid',
    'Borussia Dortmund', 'Manchester City', 'Tottenham', 'Leicester City'
  ];
  
  const shuffled = teams.sort(() => 0.5 - Math.random());
  return {
    home: shuffled[0],
    away: shuffled[1]
  };
}

function generateLiveMatchData(market) {
  const teams = getRandomTeamNames(market.title);
  const currentMinute = getRandomInt(1, 90);
  const homeScore = getRandomInt(0, 4);
  const awayScore = getRandomInt(0, 4);
  
  return {
    homeTeam: teams.home,
    awayTeam: teams.away,
    homeScore,
    awayScore,
    currentMinute,
    period: currentMinute > 45 ? '2nd Half' : '1st Half',
    status: 'live'
  };
}

function generateStatistics() {
  const homePossession = getRandomInt(35, 65);
  const awayPossession = 100 - homePossession;
  
  return {
    possession: {
      home: homePossession,
      away: awayPossession
    },
    shots: {
      home: getRandomInt(2, 15),
      away: getRandomInt(2, 15)
    },
    shotsOnTarget: {
      home: getRandomInt(1, 8),
      away: getRandomInt(1, 8)
    },
    corners: {
      home: getRandomInt(0, 10),
      away: getRandomInt(0, 10)
    },
    fouls: {
      home: getRandomInt(5, 20),
      away: getRandomInt(5, 20)
    },
    yellowCards: {
      home: getRandomInt(0, 4),
      away: getRandomInt(0, 4)
    },
    redCards: {
      home: getRandomInt(0, 1),
      away: getRandomInt(0, 1)
    }
  };
}

function generateEvents(matchData, stats) {
  const events = [];
  const players = [
    'João Silva', 'Mohamed Salah', 'Kevin De Bruyne', 'Robert Lewandowski',
    'Kylian Mbappé', 'Erling Haaland', 'Bruno Fernandes', 'Virgil van Dijk',
    'Luka Modrić', 'Pedri González', 'Jamal Musiala', 'Phil Foden'
  ];
  
  // Generate goals
  for (let i = 0; i < matchData.homeScore; i++) {
    events.push({
      type: 'goal',
      minute: getRandomInt(1, matchData.currentMinute),
      team: matchData.homeTeam,
      player: players[getRandomInt(0, players.length - 1)],
      details: 'Goal scored'
    });
  }
  
  for (let i = 0; i < matchData.awayScore; i++) {
    events.push({
      type: 'goal',
      minute: getRandomInt(1, matchData.currentMinute),
      team: matchData.awayTeam,
      player: players[getRandomInt(0, players.length - 1)],
      details: 'Goal scored'
    });
  }
  
  // Generate yellow cards
  for (let i = 0; i < stats.yellowCards.home; i++) {
    events.push({
      type: 'yellow-card',
      minute: getRandomInt(1, matchData.currentMinute),
      team: matchData.homeTeam,
      player: players[getRandomInt(0, players.length - 1)],
      details: 'Cautioned for unsporting behavior'
    });
  }
  
  for (let i = 0; i < stats.yellowCards.away; i++) {
    events.push({
      type: 'yellow-card',
      minute: getRandomInt(1, matchData.currentMinute),
      team: matchData.awayTeam,
      player: players[getRandomInt(0, players.length - 1)],
      details: 'Cautioned for unsporting behavior'
    });
  }
  
  // Generate substitutions
  const substitutions = getRandomInt(0, 4);
  for (let i = 0; i < substitutions; i++) {
    const team = Math.random() > 0.5 ? matchData.homeTeam : matchData.awayTeam;
    events.push({
      type: 'substitution',
      minute: getRandomInt(46, matchData.currentMinute),
      team: team,
      player: players[getRandomInt(0, players.length - 1)],
      details: `Substituted for ${players[getRandomInt(0, players.length - 1)]}`
    });
  }
  
  // Sort events by minute
  return events.sort((a, b) => a.minute - b.minute);
}

async function seedLiveData() {
  try {
    console.log('🚀 Starting live data seeding...');
    
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    // Clear existing live data
    await LiveData.deleteMany({});
    console.log('🧹 Cleared existing live data');
    
    // Get active sports markets (limit to 50 for demo)
    const activeMarkets = await Market.find({ 
      status: 'active',
      category: 'sports'
    }).limit(50);
    
    console.log(`📊 Found ${activeMarkets.length} active sports markets`);
    
    // Create live data for each active market
    const liveDataPromises = activeMarkets.map(async (market) => {
      const matchData = generateLiveMatchData(market);
      const statistics = generateStatistics();
      const events = generateEvents(matchData, statistics);
      
      const liveData = new LiveData({
        market: market._id,
        sport: 'football', // Default to football for sports category
        matchData,
        statistics,
        events,
        lastUpdate: new Date()
      });
      
      return liveData.save();
    });
    
    await Promise.all(liveDataPromises);
    
    console.log(`✅ Created live data for ${activeMarkets.length} markets`);
    
    // Get some statistics
    const totalLiveMarkets = await LiveData.countDocuments({ 'matchData.status': 'live' });
    const avgGoals = await LiveData.aggregate([
      {
        $group: {
          _id: null,
          avgHomeGoals: { $avg: '$matchData.homeScore' },
          avgAwayGoals: { $avg: '$matchData.awayScore' }
        }
      }
    ]);
    
    console.log('\n📈 Live Data Statistics:');
    console.log(`- Total Live Markets: ${totalLiveMarkets}`);
    console.log(`- Average Goals per Match: ${(avgGoals[0]?.avgHomeGoals + avgGoals[0]?.avgAwayGoals || 0).toFixed(2)}`);
    console.log(`- Data includes: Match scores, statistics, events, and live status`);
    
    console.log('\n🎉 Live data seeding completed successfully!');
    console.log('Live Betting page should now display active matches with real-time data');
    
  } catch (error) {
    console.error('❌ Error seeding live data:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the seeder
if (require.main === module) {
  seedLiveData();
}

module.exports = { seedLiveData };