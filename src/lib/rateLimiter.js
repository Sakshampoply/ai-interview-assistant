// Simple in-memory rate limiter for development
class RateLimiter {
  constructor() {
    this.requests = new Map();
    this.windowMs = 60000; // 1 minute window
    this.maxRequests = 20; // More conservative limit to prevent hitting quota
  }

  canMakeRequest(key = 'global') {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    
    if (!this.requests.has(key)) {
      this.requests.set(key, []);
    }
    
    const keyRequests = this.requests.get(key);
    
    // Remove old requests outside the window
    const validRequests = keyRequests.filter(timestamp => timestamp > windowStart);
    this.requests.set(key, validRequests);
    
    // Check if we can make a new request
    if (validRequests.length >= this.maxRequests) {
      const oldestRequest = Math.min(...validRequests);
      const timeToWait = oldestRequest + this.windowMs - now;
      return { allowed: false, retryAfter: Math.ceil(timeToWait / 1000) };
    }
    
    // Add current request
    validRequests.push(now);
    this.requests.set(key, validRequests);
    
    return { allowed: true };
  }
}

const globalRateLimiter = new RateLimiter();

export default globalRateLimiter;