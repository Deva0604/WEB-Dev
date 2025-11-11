const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const connectDB = require('../config/db');
const Transaction = require('../models/Transaction');
const User = require('../models/User');

const seed = async () => {
  try {
    await connectDB();
    await Transaction.deleteMany();

    let user = await User.findOne({ username: 'demo' });
    if (!user) {
      user = await User.create({ username: 'demo', password: 'password123' });
      console.log('Created demo user (username: demo, password: password123)');
    }

    const sampleTransactions = [
      {
        user: user._id,
        type: 'income',
        amount: 4500,
        category: 'Salary',
        description: 'Monthly paycheck',
        date: new Date()
      },
      {
        user: user._id,
        type: 'expense',
        amount: 150,
        category: 'Groceries',
        description: 'Weekly grocery shopping',
        date: new Date()
      },
      {
        user: user._id,
        type: 'expense',
        amount: 60,
        category: 'Transport',
        description: 'Gas refill',
        date: new Date()
      },
      {
        user: user._id,
        type: 'expense',
        amount: 1200,
        category: 'Rent',
        description: 'Monthly rent payment',
        date: new Date()
      }
    ];

    await Transaction.insertMany(sampleTransactions);
    console.log('Database seeded with sample transactions for demo user.');
    process.exit(0);
  } catch (error) {
    console.error('Failed seeding database', error);
    process.exit(1);
  }
};

seed();
