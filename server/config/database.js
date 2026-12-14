const mongoose = require('mongoose');
const { mongoDBName, mongoUri } = require('./env');

const connectDatabase = () => mongoose.connect({
    uri: mongoUri,
    dbName: mongoDBName,
});

module.exports = { connectDatabase };
