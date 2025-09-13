# Clearpoint Valuation API

A real-time property valuation API built with Express and TypeScript that integrates with RentCast to provide market value estimates, comparable properties, and detailed analysis.

## Features

- **Real-time data integration** with RentCast API for subject attributes and comparable sales
- **Market value estimation** with point estimate, range, confidence score, and list price suggestions
- **Comparable property analysis** (≤ 0.5 mi, ≤ 180 days, excluding active listings)
- **Detailed analysis breakdown** with reasoning that mirrors manual CMA style
- **Provider-agnostic architecture** - easily swap data sources
- **Auditable valuation logic** with custom weighting and condition adjustments

## Quick Start

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- RentCast API key (free for development)

### Installation

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd clearpoint-valuation-api
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```

3. **Get your RentCast API key:**
   - Visit [RentCast API Dashboard](https://app.rentcast.io/app/api)
   - Create a free account (free for development environments)
   - Generate an API key

4. **Configure your API key:**
   Edit `.env` and replace the placeholder:
   ```env
   RENTCAST_API_KEY=your_actual_api_key_here
   PORT=3000
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3000`

## API Endpoints

### POST /api/value
Get a complete property valuation with market estimate and comparable analysis.

**Request:**
```json
{
  "address": "2028 NE 17th Pl, Cape Coral, FL 33909",
  "condition": "standard",
  "photos": ["https://example.com/photo1.jpg"],
  "valuationDate": "2024-01-15T00:00:00Z"
}
```

**Response:**
```json
{
  "subject": {
    "address": "2028 NE 17th Pl, Cape Coral, FL 33909",
    "beds": 3,
    "baths": 2,
    "sqft": 1500,
    "yearBuilt": 2010,
    "condition": "standard"
  },
  "valuation": {
    "estimate": 425000,
    "rangeLow": 408000,
    "rangeHigh": 442000,
    "confidence": 0.85,
    "listPriceSuggestion": 429000
  },
  "compsUsed": [...],
  "analysis": {
    "method": "Weighted $/sf (distance • size) with condition adjustment",
    "assumptions": [...],
    "notes": [...],
    "narrative": "..."
  }
}
```

### GET /api/comps
Get raw comparable properties data.

**Query Parameters:**
- `address` (required): Property address
- `maxDistanceMiles` (optional, default: 0.5): Search radius in miles
- `maxDays` (optional, default: 180): Maximum age of comps in days

**Example:**
```bash
curl "http://localhost:3000/api/comps?address=2028%20NE%2017th%20Pl,%20Cape%20Coral,%20FL%2033909&maxDistanceMiles=0.5&maxDays=180"
```

### GET /api/health
Health check endpoint.

## Project Structure

```
.
├── .env.example              # Environment variables template
├── .gitignore               # Git ignore rules
├── package.json             # Dependencies and scripts
├── tsconfig.json           # TypeScript configuration
└── src/
    ├── index.ts            # Express app setup and server
    ├── types.ts            # TypeScript type definitions
    ├── routes/
    │   └── valuation.ts    # API route handlers
    └── lib/
        ├── valuation.ts    # Core valuation logic
        ├── utils.ts        # Utility functions
        └── providers/
            └── rentcast.ts # RentCast API integration
```

## Valuation Logic

### Data Source
- **Provider**: RentCast API (`src/lib/providers/rentcast.ts`)
- **Authentication**: X-Api-Key header from environment variables

### Comparable Selection
- **Distance**: ≤ 0.5 miles radius
- **Timeframe**: ≤ 180 days (6 months)
- **Status filtering**: Excludes "Active" listings, includes "Pending", "Sold", "Closed", etc.

### Weighting Algorithm
- **Distance factor**: Closer properties weighted higher
- **Size similarity**: Properties with similar square footage weighted higher
- **Status consideration**: Different weights for pending vs. sold properties
- **Top comps**: Uses up to 6 best comparable properties

### Condition Adjustments
- **Fixer**: -12%
- **Dated**: -6%
- **Standard**: 0% (baseline)
- **Updated**: +2%
- **High-end**: +6%
- **Luxury**: +10%

### Confidence & Range
- Based on price per square foot dispersion among used comps
- Considers number of comparable properties available
- Provides realistic high/low range estimates

## Example Usage

```bash
# Get property valuation
curl -s http://localhost:3000/api/value \
  -H 'content-type: application/json' \
  -d '{
    "address":"2028 NE 17th Pl, Cape Coral, FL 33909",
    "condition":"standard"
  }' | jq

# Health check
curl http://localhost:3000/api/health

# Get raw comps data
curl "http://localhost:3000/api/comps?address=2028%20NE%2017th%20Pl,%20Cape%20Coral,%20FL%2033909"
```

## Swapping Data Providers

The provider layer is designed to be easily swappable. You can integrate with:

- **Realtor.com** (via RapidAPI) for sold and pending endpoints
- **County deed/record services** for recorded sale prices
- **MLS data providers** for comprehensive market data

To add a new provider:
1. Create a new file in `src/lib/providers/`
2. Implement the same interface as `rentcast.ts`
3. Update the import in `src/routes/valuation.ts`

## Development

### Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `RENTCAST_API_KEY` | Your RentCast API key | Yes |
| `PORT` | Server port (default: 3000) | No |

