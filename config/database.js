if (process.env.NODE_ENV === 'production') {
  module.exports = { mongoURI: process.env.MONGO_URI || 'mongodb://localhost/vidjot-prod' };
} else {
  module.exports = { mongoURI: process.env.MONGO_URI || 'mongodb://localhost/vidjot-dev' };
}
