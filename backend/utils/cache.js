const NodeCache = require('node-cache');

// One shared in-memory cache for the whole process.
// stdTTL = 60 seconds; checkperiod sweeps expired keys every 120 s.
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

const DOCTORS_CACHE_KEY = 'doctors:all';

module.exports = { cache, DOCTORS_CACHE_KEY };
