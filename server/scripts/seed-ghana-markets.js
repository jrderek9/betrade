const mongoose = require('mongoose');
const Market = require('../models/Market');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://mongodb-primary:27017/betrade';

// Ghana-specific market templates
const ghanaMarketTemplates = {
  weather: [
    {
      titleTemplate: 'Rainfall in {city} - {month} {year}',
      descriptionTemplate: 'Will {city} record more than {amount}mm of rainfall in {month} {year}?',
      outcomes: ['Yes', 'No'],
      duration: 30 * 24 * 60 * 60 * 1000, // 30 days
    },
    {
      titleTemplate: 'Harmattan Season Duration - {year}',
      descriptionTemplate: 'Will the Harmattan season last more than {weeks} weeks in {year}?',
      outcomes: ['Yes', 'No'],
      duration: 90 * 24 * 60 * 60 * 1000, // 90 days
    },
    {
      titleTemplate: 'First Rains in {region} - {year}',
      descriptionTemplate: 'When will the first significant rains (>10mm) fall in {region} in {year}?',
      outcomes: ['Before March', 'March', 'April', 'May', 'After May'],
      duration: 120 * 24 * 60 * 60 * 1000, // 120 days
    },
    {
      titleTemplate: 'Temperature Record in {city}',
      descriptionTemplate: 'Will {city} record a temperature above {temp}°C this year?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000, // 365 days
    },
    {
      titleTemplate: 'Flooding in {region} - Rainy Season {year}',
      descriptionTemplate: 'Will {region} experience significant flooding during the {year} rainy season?',
      outcomes: ['Yes', 'No'],
      duration: 180 * 24 * 60 * 60 * 1000, // 180 days
    }
  ],
  social: [
    {
      titleTemplate: 'Ghana Census {year} Population',
      descriptionTemplate: 'Will Ghana\'s population exceed {population} million in the {year} census?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'University Admission Rate {year}',
      descriptionTemplate: 'Will the university admission rate in Ghana exceed {rate}% in {year}?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Mobile Money Transactions - {year}',
      descriptionTemplate: 'Will mobile money transactions in Ghana exceed GH₵{amount} billion in {year}?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Internet Penetration Rate {year}',
      descriptionTemplate: 'Will internet penetration in Ghana reach {rate}% by end of {year}?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Ghana Card Registration',
      descriptionTemplate: 'How many million Ghanaians will have registered for Ghana Card by end of {year}?',
      outcomes: ['Under 16M', '16-18M', '18-20M', 'Over 20M'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Cocoa Production {year}',
      descriptionTemplate: 'Will Ghana\'s cocoa production exceed {amount} thousand tonnes in {year}?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Gold Production {year}',
      descriptionTemplate: 'Will Ghana maintain its position as Africa\'s top gold producer in {year}?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Cedi Exchange Rate vs USD',
      descriptionTemplate: 'Will the Ghana Cedi trade above GH₵{rate} to 1 USD by end of {year}?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    }
  ],
  elections: [
    {
      titleTemplate: 'Presidential Election {year} - Voter Turnout',
      descriptionTemplate: 'Will voter turnout exceed {rate}% in the {year} presidential election?',
      outcomes: ['Yes', 'No'],
      duration: 30 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Parliamentary Seats {year}',
      descriptionTemplate: 'Which party will win the most parliamentary seats in {year}?',
      outcomes: ['NPP', 'NDC', 'Other'],
      duration: 30 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Youth Participation in Elections {year}',
      descriptionTemplate: 'Will youth (18-35) voter participation exceed {rate}% in {year}?',
      outcomes: ['Yes', 'No'],
      duration: 30 * 24 * 60 * 60 * 1000,
    }
  ],
  development: [
    {
      titleTemplate: 'Road Infrastructure - {project}',
      descriptionTemplate: 'Will the {project} road project be completed by {date}?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Power Generation Capacity {year}',
      descriptionTemplate: 'Will Ghana\'s power generation capacity exceed {capacity}MW by {year}?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Free SHS Program Impact',
      descriptionTemplate: 'Will secondary school enrollment exceed {number} million students in {year}?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Digital Ghana Agenda',
      descriptionTemplate: 'Will Ghana achieve {target}% digital literacy by {year}?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    }
  ],
  health: [
    {
      titleTemplate: 'NHIS Coverage {year}',
      descriptionTemplate: 'Will NHIS active membership exceed {number} million by {year}?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Malaria Cases Reduction {year}',
      descriptionTemplate: 'Will malaria cases reduce by {rate}% compared to previous year?',
      outcomes: ['Yes', 'No'],
      duration: 365 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'COVID-19 Vaccination Rate',
      descriptionTemplate: 'Will {rate}% of Ghana\'s population be fully vaccinated by {date}?',
      outcomes: ['Yes', 'No'],
      duration: 180 * 24 * 60 * 60 * 1000,
    }
  ],
  sports: [
    {
      titleTemplate: 'Black Stars AFCON {year} Performance',
      descriptionTemplate: 'How far will Ghana\'s Black Stars go in AFCON {year}?',
      outcomes: ['Group Stage', 'Round of 16', 'Quarter Finals', 'Semi Finals', 'Final'],
      duration: 60 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Ghana Premier League {season}',
      descriptionTemplate: 'Which team will win the Ghana Premier League {season} title?',
      outcomes: ['Hearts of Oak', 'Asante Kotoko', 'Medeama', 'Dreams FC', 'Other'],
      duration: 300 * 24 * 60 * 60 * 1000,
    },
    {
      titleTemplate: 'Olympics {year} - Ghana Medal Count',
      descriptionTemplate: 'How many medals will Ghana win at the {year} Olympics?',
      outcomes: ['0', '1', '2', '3+'],
      duration: 30 * 24 * 60 * 60 * 1000,
    }
  ]
};

// Ghana-specific data
const ghanaData = {
  weather: {
    cities: ['Accra', 'Kumasi', 'Tamale', 'Cape Coast', 'Ho', 'Wa', 'Bolgatanga', 'Sunyani', 'Koforidua', 'Sekondi-Takoradi'],
    regions: ['Greater Accra', 'Ashanti', 'Northern', 'Western', 'Eastern', 'Central', 'Volta', 'Upper East', 'Upper West', 'Brong-Ahafo'],
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    amounts: [50, 100, 150, 200, 250, 300],
    temperatures: [35, 38, 40, 42, 45],
    weeks: [8, 10, 12, 14, 16]
  },
  social: {
    years: [2024, 2025, 2026],
    populations: [32, 33, 34, 35],
    rates: [75, 80, 85, 90, 95],
    amounts: [800, 900, 1000, 1200, 1500],
    cocoaAmounts: [800, 850, 900, 950, 1000],
    exchangeRates: [12, 13, 14, 15, 16, 17, 18]
  },
  development: {
    projects: ['Accra-Tema Motorway Extension', 'Northern Corridor Road', 'Eastern Corridor Road', 'Kumasi Ring Road'],
    capacities: [4000, 4500, 5000, 5500, 6000],
    targets: [60, 65, 70, 75, 80],
    numbers: [1.2, 1.3, 1.4, 1.5, 1.6]
  },
  health: {
    numbers: [12, 13, 14, 15, 16],
    reductionRates: [10, 15, 20, 25, 30],
    vaccinationRates: [70, 75, 80, 85, 90]
  },
  sports: {
    seasons: ['2024/25', '2025/26', '2026/27']
  }
};

// Helper functions
function getRandomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomPrice() {
  return parseFloat((1.1 + Math.random() * 8.9).toFixed(2));
}

function getRandomVolume() {
  return Math.floor(1000 + Math.random() * 99000);
}

function generateGhanaMarketData(category, template, data) {
  const market = {};
  
  let title = template.titleTemplate;
  let description = template.descriptionTemplate;
  
  const replacements = {};
  const currentYear = new Date().getFullYear();
  
  switch (category) {
    case 'weather':
      replacements.city = getRandomElement(data.weather.cities);
      replacements.region = getRandomElement(data.weather.regions);
      replacements.month = getRandomElement(data.weather.months);
      replacements.year = currentYear;
      replacements.amount = getRandomElement(data.weather.amounts);
      replacements.temp = getRandomElement(data.weather.temperatures);
      replacements.weeks = getRandomElement(data.weather.weeks);
      break;
      
    case 'social':
      replacements.year = getRandomElement(data.social.years);
      replacements.population = getRandomElement(data.social.populations);
      replacements.rate = getRandomElement(data.social.rates);
      replacements.amount = getRandomElement(data.social.amounts);
      replacements.rate2 = getRandomElement(data.social.exchangeRates);
      break;
      
    case 'elections':
      replacements.year = Math.random() > 0.5 ? 2024 : 2028;
      replacements.rate = getRandomElement(data.social.rates);
      break;
      
    case 'development':
      replacements.project = getRandomElement(data.development.projects);
      replacements.date = `December ${currentYear + 1}`;
      replacements.capacity = getRandomElement(data.development.capacities);
      replacements.year = getRandomElement(data.social.years);
      replacements.target = getRandomElement(data.development.targets);
      replacements.number = getRandomElement(data.development.numbers);
      break;
      
    case 'health':
      replacements.year = getRandomElement(data.social.years);
      replacements.number = getRandomElement(data.health.numbers);
      replacements.rate = getRandomElement(data.health.reductionRates);
      replacements.rate2 = getRandomElement(data.health.vaccinationRates);
      replacements.date = `June ${currentYear + 1}`;
      break;
      
    case 'sports':
      replacements.year = currentYear + 1;
      replacements.season = getRandomElement(data.sports.seasons);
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
  market.subcategory = getSubcategory(category);
  
  market.outcomes = template.outcomes.map((outcome, index) => {
    const backPrice = getRandomPrice();
    const layPrice = backPrice + (0.02 + Math.random() * 0.08);
    
    return {
      id: `outcome-${index}`,
      name: outcome,
      odds: {
        back: parseFloat(backPrice.toFixed(2)),
        lay: parseFloat(layPrice.toFixed(2))
      },
      volume: getRandomVolume(),
      winner: false
    };
  });
  
  const now = new Date();
  const startOffset = Math.random() < 0.3 ? Math.random() * 7 * 24 * 60 * 60 * 1000 : -Math.random() * 24 * 60 * 60 * 1000;
  market.startTime = new Date(now.getTime() + startOffset);
  market.endTime = new Date(market.startTime.getTime() + template.duration);
  market.status = startOffset < 0 ? 'active' : 'pending';
  market.totalVolume = getRandomVolume();
  market.totalMatched = Math.floor(market.totalVolume * (0.3 + Math.random() * 0.4));
  market.commission = 0.02;
  
  // Add Ghana-specific tags
  market.tags = getMarketTags(category, title);
  market.region = 'Ghana';
  market.language = 'en';
  
  return market;
}

function getSubcategory(category) {
  const subcategories = {
    weather: 'Climate & Environment',
    social: 'Society & Economy',
    elections: 'Politics & Governance',
    development: 'Infrastructure & Development',
    health: 'Health & Wellness',
    sports: 'Ghana Sports'
  };
  return subcategories[category] || 'General';
}

function getMarketTags(category, title) {
  const baseTags = ['Ghana', 'West Africa'];
  
  if (title.includes('Accra')) baseTags.push('Accra', 'Greater Accra');
  if (title.includes('Kumasi')) baseTags.push('Kumasi', 'Ashanti');
  if (title.includes('Tamale')) baseTags.push('Tamale', 'Northern Region');
  if (title.includes('Black Stars')) baseTags.push('Football', 'National Team');
  if (title.includes('AFCON')) baseTags.push('AFCON', 'Football', 'Tournament');
  if (title.includes('Cedi')) baseTags.push('Currency', 'Economy', 'Exchange Rate');
  if (title.includes('Cocoa')) baseTags.push('Agriculture', 'Export', 'Economy');
  if (title.includes('Gold')) baseTags.push('Mining', 'Export', 'Economy');
  
  return baseTags;
}

async function seedGhanaMarkets() {
  try {
    console.log('🇬🇭 Starting Ghana-specific market seeding...');
    
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    // Get admin user
    const adminUser = await User.findOne({ username: 'admin' });
    if (!adminUser) {
      throw new Error('Admin user not found');
    }
    
    const markets = [];
    const categories = ['weather', 'social', 'elections', 'development', 'health', 'sports'];
    
    // Create 200 Ghana-specific markets
    const totalMarkets = 200;
    console.log(`📊 Creating ${totalMarkets} Ghana-specific markets...`);
    
    for (let i = 0; i < totalMarkets; i++) {
      const category = getRandomElement(categories);
      const templates = ghanaMarketTemplates[category];
      const template = getRandomElement(templates);
      
      const marketData = generateGhanaMarketData(category, template, ghanaData);
      marketData.createdBy = adminUser._id;
      
      const market = await Market.create(marketData);
      markets.push(market);
      
      if ((i + 1) % 50 === 0) {
        console.log(`📈 Created ${i + 1} markets...`);
      }
    }
    
    console.log(`✅ Created ${markets.length} Ghana-specific markets`);
    
    // Get statistics
    const stats = await Market.aggregate([
      { $match: { region: 'Ghana' } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalVolume: { $sum: '$totalVolume' }
        }
      },
      { $sort: { count: -1 } }
    ]);
    
    console.log('\n📊 Ghana Market Statistics:');
    stats.forEach(stat => {
      console.log(`- ${stat._id}: ${stat.count} markets, GH₵${stat.totalVolume.toLocaleString()} volume`);
    });
    
    const activeMarkets = await Market.countDocuments({ region: 'Ghana', status: 'active' });
    const pendingMarkets = await Market.countDocuments({ region: 'Ghana', status: 'pending' });
    
    console.log(`\n📈 Market Status:`);
    console.log(`- Active: ${activeMarkets}`);
    console.log(`- Pending: ${pendingMarkets}`);
    
    console.log('\n🎉 Ghana market seeding completed successfully!');
    console.log('Markets now include:');
    console.log('• Weather predictions (rainfall, harmattan, temperature)');
    console.log('• Social issues (education, economy, technology)');
    console.log('• Political events (elections, governance)');
    console.log('• Development projects (infrastructure, energy)');
    console.log('• Health initiatives (NHIS, vaccination, disease control)');
    console.log('• Sports events (Black Stars, Premier League, Olympics)');
    
  } catch (error) {
    console.error('❌ Error seeding Ghana markets:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the seeder
if (require.main === module) {
  seedGhanaMarkets();
}

module.exports = { seedGhanaMarkets };