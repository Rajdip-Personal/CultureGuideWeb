require('dotenv').config();
const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize OpenAI client with 45 second timeout
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 45000, // 45 seconds (OpenAI can be slow for complex requests)
});

// Request logger - log every incoming request
app.use((req, res, next) => {
  const now = new Date().toISOString();
  console.log(`[${now}] ${req.method} ${req.url} from ${req.ip} origin=${req.headers.origin || 'none'}`);
  next();
});

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(cors({
  origin: true,
  methods: ['GET', 'POST'],
  credentials: true,
}));

// ==================== API KEY AUTHENTICATION ====================

const API_KEY = process.env.API_KEY;

function authenticateApiKey(req, res, next) {
  // Skip auth for health check
  if (req.path === '/health') {
    return next();
  }

  const clientApiKey = req.headers['x-api-key'];

  if (!clientApiKey) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'API key is required. Include X-API-Key header.'
    });
  }

  if (clientApiKey !== API_KEY) {
    console.warn('[Auth] Invalid API key attempt from:', req.ip);
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid API key'
    });
  }

  next();
}

// Apply authentication to all routes
app.use(authenticateApiKey);

// Health check endpoint (public, no auth required)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ==================== INPUT VALIDATION ====================

function validateText(text, maxLength = 5000) {
  if (!text || typeof text !== 'string') {
    throw new Error('Invalid input: text must be a non-empty string');
  }

  const trimmed = text.trim();
  if (trimmed.length === 0) {
    throw new Error('Input cannot be empty');
  }

  if (trimmed.length > maxLength) {
    throw new Error(`Input exceeds maximum length of ${maxLength} characters`);
  }

  return trimmed;
}

function validatePlaceId(placeId) {
  if (!placeId || typeof placeId !== 'string') {
    throw new Error('Invalid place_id');
  }
  // Place IDs are alphanumeric with underscores/dashes
  if (!/^[A-Za-z0-9_-]+$/.test(placeId)) {
    throw new Error('Invalid place_id format');
  }
  return placeId;
}

// ==================== OPENAI API ENDPOINTS ====================

// Analyze restaurant review with AI
app.post('/api/ai/analyze-review', async (req, res) => {
  try {
    const { reviewText } = req.body;

    // Validate input
    const validated = validateText(reviewText, 2000);

    console.log(`[AI] Analyzing review (${validated.length} chars)`);

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful restaurant review analyzer. Provide concise analysis of reviews, focusing on food quality, service, ambiance, and value. Keep responses under 200 words.'
        },
        {
          role: 'user',
          content: validated
        }
      ],
      max_tokens: 300,
      temperature: 0.7,
    });

    const analysis = response.choices[0]?.message?.content || '';

    res.json({
      analysis,
      usage: response.usage,
    });

  } catch (error) {
    console.error('[AI] Error:', error.message);
    res.status(error.status || 500).json({
      error: error.message || 'Failed to analyze review',
    });
  }
});

// Parse itinerary with AI
app.post('/api/ai/parse-itinerary', async (req, res) => {
  try {
    const { itineraryText, cityName } = req.body;

    // Validate inputs
    const validatedItinerary = validateText(itineraryText, 3000);
    const validatedCity = validateText(cityName, 100);

    console.log(`[AI] Parsing itinerary for ${validatedCity}`);
    console.log(`[AI] Text length: ${validatedItinerary.length} characters`);
    console.log(`[AI] Calling OpenAI API...`);
    const startTime = Date.now();

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: `You are an itinerary parser for ${validatedCity}. Parse the user's itinerary and return a JSON array of attractions.

⚠️ CRITICAL FIRST STEP - HOTEL EXTRACTION:
BEFORE parsing anything else, scan the ENTIRE text for hotel mentions:
- Look for: "hotel", "staying at", "overnight at", "start from", "return to"
- PRESERVE the FULL hotel name including neighborhood, street, or brand qualifiers:
  * "Hôtel Atlantis Saint-Germain-Des-Prés" → "Hotel: Atlantis Saint-Germain-Des-Prés"
  * "Start from hotel Atlantis on Rue du Vieux Colombier" → "Hotel: Atlantis Rue du Vieux Colombier"
  * "Staying at Marriott Champs-Élysées" → "Hotel: Marriott Champs-Élysées"
  * "Leave from the Ritz Paris" → "Hotel: Ritz Paris"
- Do NOT shorten hotel names. "Atlantis Saint-Germain" must NOT become just "Atlantis".
- If you find ANY hotel mention, you MUST add it as the FIRST item:
  {
    "name": "Hotel: [Full Hotel Name]",
    "estimatedDuration": 0,
    "isPlaceholder": false,
    "isHotel": true
  }

IMPORTANT RULES FOR ATTRACTIONS:
1. Extract ONLY actual attraction names (museums, landmarks, parks, streets, neighborhoods)
2. IGNORE section headers or descriptive titles (e.g., "The Grand Walk", "Morning Activities", "Day 1")
3. When you see descriptive text followed by a location, extract ONLY the location:
   - "The Grand Walk. Walk up the Champs-Élysées. It's 30 mins..." → Extract: "Champs-Élysées" (30 min)
   - "Scenic stroll. Visit the Eiffel Tower gardens..." → Extract: "Eiffel Tower gardens"
4. Extract duration from parentheses or context:
   - "(2-3 hours)" → use middle value (2.5 hours = 150 minutes)
   - "30 mins of window shopping" → 30 minutes
   - If no duration mentioned, use 60 minutes as default
5. Do NOT add meal breaks or placeholders — the app handles meal recommendations separately
6. If the user explicitly mentions a meal ("lunch at Café X"), extract the venue as a normal attraction
7. Ignore pure walking time entries:
   - "10 min walk to X" → ignore, but keep destination X if it's an attraction
8. Convert all durations to minutes (e.g., "2 hours" = 120, "30 min" = 30)
9. DO NOT calculate or include times - the frontend will calculate times based on distance and start time

EXAMPLE INPUT WITH HOTEL:
"Start from Hôtel Atlantis Saint-Germain. Visit the Louvre, then Arc de Triomphe. Overnight at hotel."

CORRECT OUTPUT (note hotel with FULL name as first item):
[
  {
    "name": "Hotel: Atlantis Saint-Germain",
    "estimatedDuration": 0,
    "isPlaceholder": false,
    "isHotel": true
  },
  {
    "name": "The Louvre",
    "estimatedDuration": 60,
    "isPlaceholder": false
  },
  {
    "name": "Arc de Triomphe",
    "estimatedDuration": 45,
    "isPlaceholder": false
  }
]

Return ONLY the JSON array, no other text.`
        },
        {
          role: 'user',
          content: validatedItinerary
        }
      ],
      max_tokens: 800,
      temperature: 0.3,
    });

    const elapsed = Date.now() - startTime;
    console.log(`[AI] OpenAI response received in ${elapsed}ms`);

    const parsed = response.choices[0]?.message?.content || '';
    console.log(`[AI] Parsed length: ${parsed.length} characters`);

    res.json({
      parsed,
      usage: response.usage,
    });

  } catch (error) {
    console.error('[AI] Error:', error.message);
    res.status(error.status || 500).json({
      error: error.message || 'Failed to parse itinerary',
    });
  }
});

// ==================== GOOGLE PLACES API ENDPOINTS ====================

const GOOGLE_API_BASE = 'https://maps.googleapis.com/maps/api';
const GOOGLE_API_KEY = process.env.GOOGLE_PLACES_API_KEY;

// Search nearby places
app.post('/api/places/search', async (req, res) => {
  try {
    const { latitude, longitude, radius, type, keyword } = req.body;

    // Validate inputs
    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'Latitude and longitude required' });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ error: 'Invalid coordinates' });
    }

    const searchRadius = Math.min(parseInt(radius) || 1500, 5000); // Max 5km

    console.log(`[Places] Searching near ${lat},${lng}`);

    const params = {
      location: `${lat},${lng}`,
      radius: searchRadius,
      key: GOOGLE_API_KEY,
    };

    if (type) params.type = type;
    if (keyword) params.keyword = validateText(keyword, 100);

    const response = await axios.get(
      `${GOOGLE_API_BASE}/place/nearbysearch/json`,
      { params }
    );

    res.json(response.data);

  } catch (error) {
    console.error('[Places] Search error:', error.message);
    res.status(500).json({
      error: 'Failed to search places',
      details: error.response?.data || error.message,
    });
  }
});

// Get place details
app.get('/api/places/details/:placeId', async (req, res) => {
  try {
    const placeId = validatePlaceId(req.params.placeId);

    console.log(`[Places] Getting details for ${placeId}`);

    const response = await axios.get(
      `${GOOGLE_API_BASE}/place/details/json`,
      {
        params: {
          place_id: placeId,
          fields: 'name,formatted_address,rating,price_level,opening_hours,photos,reviews,website,formatted_phone_number,geometry',
          key: GOOGLE_API_KEY,
        }
      }
    );

    res.json(response.data);

  } catch (error) {
    console.error('[Places] Details error:', error.message);
    res.status(500).json({
      error: 'Failed to get place details',
      details: error.response?.data || error.message,
    });
  }
});

// Get place photo
app.get('/api/places/photo/:photoReference', async (req, res) => {
  try {
    const photoReference = req.params.photoReference;
    const maxWidth = Math.min(parseInt(req.query.maxwidth) || 400, 1600);

    console.log(`[Places] Getting photo ${photoReference}`);

    const photoUrl = `${GOOGLE_API_BASE}/place/photo?maxwidth=${maxWidth}&photo_reference=${photoReference}&key=${GOOGLE_API_KEY}`;

    // Return the photo URL for client to fetch directly
    // Or proxy the image:
    const response = await axios.get(photoUrl, { responseType: 'arraybuffer' });

    res.set('Content-Type', 'image/jpeg');
    res.send(response.data);

  } catch (error) {
    console.error('[Places] Photo error:', error.message);
    res.status(500).json({
      error: 'Failed to get place photo',
    });
  }
});

// Geocoding - convert address to coordinates
app.post('/api/geocoding/lookup', async (req, res) => {
  try {
    const { address } = req.body;

    const validatedAddress = validateText(address, 200);

    console.log(`[Geocoding] Looking up: ${validatedAddress}`);

    const response = await axios.get(
      `${GOOGLE_API_BASE}/geocode/json`,
      {
        params: {
          address: validatedAddress,
          key: GOOGLE_API_KEY,
        }
      }
    );

    res.json(response.data);

  } catch (error) {
    console.error('[Geocoding] Error:', error.message);
    res.status(500).json({
      error: 'Failed to geocode address',
      details: error.response?.data || error.message,
    });
  }
});

// ==================== ERROR HANDLING ====================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    path: req.path,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Server] Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// ==================== START SERVER ====================

// Listen on all network interfaces (0.0.0.0) so phone can connect
app.listen(PORT, '0.0.0.0', () => {
  console.log('========================================');
  console.log(`🚀 CultureGuide Backend Server Running`);
  console.log(`========================================`);
  console.log(`Port: ${PORT}`);
  console.log(`Host: 0.0.0.0 (accessible from local network)`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`From phone: http://192.168.68.69:${PORT}/health`);
  console.log('========================================');
  console.log('');
  console.log('Available endpoints:');
  console.log('  POST /api/ai/analyze-review');
  console.log('  POST /api/ai/parse-itinerary');
  console.log('  POST /api/places/search');
  console.log('  GET  /api/places/details/:placeId');
  console.log('  GET  /api/places/photo/:photoReference');
  console.log('  POST /api/geocoding/lookup');
  console.log('========================================');
});
