const { createClient } = require('redis');
const logger = require('../utils/logger');

// Connect to Redis
const connectRedis = async () => {
  try {
    const redisClient = createClient({
      url: process.env.REDIS_URL,
    });
    
    redisClient.on('error', (err) => logger.error('Redis Client Error:', err));
    
    await redisClient.connect();
    logger.info('Redis Connected');
    
    return redisClient;
  } catch (error) {
    logger.error('Redis Connection Error:', error);
    process.exit(1);
  }
};

module.exports = connectRedis;