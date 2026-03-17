# CultureGuide Backend API

Secure API proxy server for CultureGuide mobile app. Protects API keys and provides rate limiting.

## 🔒 Security Features

- API keys stored securely on server (never exposed to client)
- Input validation and sanitization
- CORS protection
- Request rate limiting (planned)
- Error handling and logging

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment

The `.env` file has already been created with your API keys. **Never commit this file to Git!**

```bash
# Verify .env file exists
cat .env
```

### 3. Start the Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on `http://localhost:3000`

### 4. Test the Server

```bash
# Health check
curl http://localhost:3000/health

# Test AI endpoint
curl -X POST http://localhost:3000/api/ai/analyze-review \
  -H "Content-Type: application/json" \
  -D '{"reviewText": "Great food and service!"}'
```

## 📡 API Endpoints

### OpenAI Endpoints

- `POST /api/ai/analyze-review` - Analyze restaurant reviews
  - Body: `{ "reviewText": string }`

- `POST /api/ai/parse-itinerary` - Parse travel itinerary
  - Body: `{ "itineraryText": string, "cityName": string }`

### Google Places Endpoints

- `POST /api/places/search` - Search nearby places
  - Body: `{ "latitude": number, "longitude": number, "radius": number, "type": string, "keyword": string }`

- `GET /api/places/details/:placeId` - Get place details

- `GET /api/places/photo/:photoReference` - Get place photo

### Geocoding Endpoints

- `POST /api/geocoding/lookup` - Convert address to coordinates
  - Body: `{ "address": string }`

## 🔧 Configuration

Environment variables in `.env`:

```env
OPENAI_API_KEY=your-openai-key
GOOGLE_PLACES_API_KEY=your-google-places-key
PORT=3000
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:8081,exp://localhost:8081
```

## 🚀 Deployment

### Option 1: Heroku

```bash
# Login to Heroku
heroku login

# Create app
heroku create culture-guide-backend

# Set environment variables
heroku config:set OPENAI_API_KEY=your-key
heroku config:set GOOGLE_PLACES_API_KEY=your-key
heroku config:set NODE_ENV=production

# Deploy
git push heroku main
```

### Option 2: Railway

1. Go to https://railway.app
2. Create new project from GitHub repo
3. Add environment variables
4. Deploy automatically

### Option 3: AWS/GCP/Azure

Deploy as a containerized Node.js app or serverless function.

## 📝 Notes

- **Security**: The `.env` file contains sensitive API keys. Never commit it to version control.
- **Rate Limiting**: Consider adding rate limiting for production (express-rate-limit package)
- **Monitoring**: Add logging service (e.g., Logtail, Datadog) for production
- **Scaling**: Use load balancer if traffic increases

## 🛠️ Development

The server uses:
- **Express**: Web framework
- **OpenAI**: AI analysis
- **Axios**: HTTP requests to Google APIs
- **CORS**: Cross-origin support
- **dotenv**: Environment variables

## ⚠️ Security Reminders

1. ✅ Never commit `.env` file
2. ✅ Rotate API keys if exposed
3. ✅ Use HTTPS in production
4. ✅ Add authentication for production
5. ✅ Monitor API usage and costs
