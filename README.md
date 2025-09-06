# IFSC Service - Brixo Backend Assignment

A robust Node.js service that provides IFSC (Indian Financial System Code) details via REST API with intelligent caching, database storage, and external API integration.

## 🚀 Features

- **Smart Data Retrieval**: Checks cache → database → external API in that order
- **Redis Caching**: Fast response times with configurable TTL
- **Database Storage**: MongoDB with Mongoose ODM for persistent storage
- **External API Integration**: Razorpay IFSC API with extensible provider pattern
- **Input Validation**: Comprehensive IFSC code format validation
- **Error Handling**: Graceful error handling with meaningful messages
- **Security**: Rate limiting, CORS, Helmet security headers
- **TypeScript**: Full type safety and modern JavaScript features
- **Extensible Design**: Easy to add new IFSC providers in the future

## 📋 Requirements

- Node.js >= 18.0.0
- MongoDB >= 4.4
- Redis >= 6.0
- npm or yarn

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ifcs-service
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   # Server Configuration
   PORT=3000
   NODE_ENV=development

   # Database Configuration
   MONGO_URI=mongodb://localhost:27017/ifsc_service

   # Redis Configuration
   REDIS_HOST=localhost
   REDIS_PORT=6379
   REDIS_PASSWORD=

   # Cache Configuration
   CACHE_TTL=300
   DATA_EXPIRY_DAYS=7

   # External API Configuration
   RAZORPAY_IFSC_BASE_URL=https://ifsc.razorpay.com

   # Rate Limiting
   RATE_LIMIT_WINDOW_MS=900000
   RATE_LIMIT_MAX_REQUESTS=100
   ```

4. **Start Services**
   
   Make sure MongoDB and Redis are running:
   ```bash
   # MongoDB
   mongod

   # Redis
   redis-server
   ```

5. **Build and Run**
   ```bash
   # Development mode
   npm run dev

   # Production build
   npm run build
   npm start

   # Watch mode for development
   npm run dev:watch
   ```

## 📚 API Documentation

### Base URL
```
http://localhost:3000
```

### Endpoints

#### 1. Health Check
```http
GET /health
```

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 123.45,
  "environment": "development"
}
```

#### 2. Get IFSC Details
```http
GET /api/ifsc/:ifsc
```

**Parameters:**
- `ifsc` (string, required): IFSC code (e.g., HDFC0001234)

**Example Request:**
```http
GET /api/ifsc/HDFC0001234
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "ifsc": "HDFC0001234",
    "bank": "HDFC Bank",
    "branch": "Main Branch",
    "address": "123 Main Street",
    "contact": "9876543210",
    "city": "Mumbai",
    "district": "Mumbai",
    "state": "Maharashtra",
    "lastUpdated": "2024-01-15T10:30:00.000Z"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Error Responses:**

**Invalid IFSC Format (400):**
```json
{
  "error": "Invalid IFSC code format",
  "message": "IFSC code must be 11 characters long: 4 letters + 0 + 6 alphanumeric characters (e.g., HDFC0001234)",
  "provided": "INVALID123"
}
```

**IFSC Not Found (404):**
```json
{
  "success": false,
  "error": "IFSC not found",
  "message": "No details found for IFSC code: HDFC0001234",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Service Unavailable (503):**
```json
{
  "success": false,
  "error": "Service temporarily unavailable",
  "message": "External IFSC service is currently unavailable. Please try again later.",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

#### 3. API Information
```http
GET /api/ifsc
```

**Response:**
```json
{
  "service": "IFSC Details API",
  "version": "1.0.0",
  "description": "Get Indian Financial System Code (IFSC) details",
  "endpoints": {
    "GET /api/ifsc/:ifsc": {
      "description": "Get IFSC details by code",
      "example": "/api/ifsc/HDFC0001234",
      "parameters": {
        "ifsc": {
          "type": "string",
          "required": true,
          "format": "4 letters + 0 + 6 alphanumeric characters",
          "example": "HDFC0001234"
        }
      }
    }
  },
  "features": [
    "Database caching with configurable expiry",
    "Redis caching for improved performance",
    "Automatic data refresh from external APIs",
    "Input validation and sanitization",
    "Rate limiting and security headers"
  ]
}
```

## 🏗️ Architecture

### Data Flow
1. **Request** → Input validation and sanitization
2. **Cache Check** → Redis lookup (fastest)
3. **Database Check** → MongoDB lookup with expiry validation
4. **External API** → Razorpay IFSC API (if data is stale/missing)
5. **Update** → Store in database and cache
6. **Response** → Return formatted data

### Key Components

- **Routes** (`src/routes/ifsc.ts`): Express routes with validation middleware
- **Service** (`src/services/ifscService.ts`): Business logic with provider pattern
- **Model** (`src/models/Ifsc.ts`): Mongoose schema for IFSC data
- **Validation** (`src/utils/validation.ts`): Input validation utilities
- **App** (`src/app.ts`): Express app configuration with middleware

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/ifsc_service` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `REDIS_PASSWORD` | Redis password | - |
| `CACHE_TTL` | Cache TTL in seconds | `300` |
| `DATA_EXPIRY_DAYS` | Database data expiry in days | `7` |
| `RAZORPAY_IFSC_BASE_URL` | External API base URL | `https://ifsc.razorpay.com` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in ms | `900000` |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `100` |

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run linting
npm run lint

# Fix linting issues
npm run lint:fix
```

## 🐳 Docker Support (Bonus)

### Docker Compose Setup

Create `docker-compose.yml`:

```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - MONGO_URI=mongodb://mongo:27017/ifsc_service
      - REDIS_HOST=redis
    depends_on:
      - mongo
      - redis

  mongo:
    image: mongo:6.0
    ports:
      - "27017:27017"
    volumes:
      - mongo_data:/data/db

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  mongo_data:
```

### Docker Commands

```bash
# Build and run with Docker Compose
docker-compose up --build

# Run in background
docker-compose up -d

# Stop services
docker-compose down
```

## 📊 Performance Features

- **Multi-level Caching**: Redis (fast) → Database (persistent) → External API (fresh)
- **Configurable TTL**: Adjust cache and data expiry based on requirements
- **Rate Limiting**: Prevent abuse with configurable limits
- **Connection Pooling**: Efficient database connections
- **Error Resilience**: Graceful degradation when services are unavailable

## 🔒 Security Features

- **Input Validation**: Comprehensive IFSC format validation
- **Rate Limiting**: Prevent API abuse
- **CORS**: Configurable cross-origin resource sharing
- **Helmet**: Security headers
- **Input Sanitization**: Prevent injection attacks

## 🚀 Deployment

### Production Checklist

1. Set `NODE_ENV=production`
2. Configure production MongoDB and Redis
3. Set up proper logging
4. Configure reverse proxy (nginx)
5. Set up monitoring and health checks
6. Configure SSL/TLS certificates

### Environment-specific Configurations

```bash
# Production
NODE_ENV=production
MONGO_URI=mongodb://prod-mongo:27017/ifsc_service
REDIS_HOST=prod-redis
CACHE_TTL=600
DATA_EXPIRY_DAYS=30
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📝 License

MIT License - see LICENSE file for details

## 🆘 Support

For issues and questions:
1. Check the API documentation above
2. Review the error messages
3. Check server logs
4. Verify MongoDB and Redis connections

## 🎯 Assignment Completion

This implementation fulfills all the requirements:

✅ **API Endpoint**: GET `/api/ifsc/:ifsc` with JSON response  
✅ **External API Integration**: Razorpay IFSC API  
✅ **Database Layer**: MongoDB with Mongoose ODM  
✅ **Smart Data Retrieval**: Cache → DB → External API with configurable expiry  
✅ **Caching**: Redis with configurable TTL  
✅ **Extensibility**: Provider pattern for easy API integration  
✅ **Tech Stack**: Node.js + TypeScript + Express + MongoDB + Redis  
✅ **Documentation**: Comprehensive README and API docs  
✅ **Bonus**: Docker setup and unit tests structure  

---

**Built for Brixo Backend Engineer Assignment** 🚀
