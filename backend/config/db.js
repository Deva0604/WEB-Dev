const mongoose = require('mongoose');

let connection = null;

const connectDB = async () => {
  if (connection) {
    return connection;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI environment variable is not set.');
  }

  mongoose.set('strictQuery', true);

  connection = await mongoose.connect(uri, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });

  console.log('MongoDB connected');
  return connection;
};

module.exports = connectDB;
