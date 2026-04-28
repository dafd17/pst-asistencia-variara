const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        await mongoose.connect('mongodb://127.0.0.1:27017/Luis_Variara');
        console.log('MongoDB Conectado');
    } catch (err) {
        console.error('Error', err.message) ;
        process.exit(1);
    }
};

module.exports = connectDB;