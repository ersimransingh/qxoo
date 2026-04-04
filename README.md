# Qxoo - URL Shortener

A secure, fast, and feature-rich URL shortener built with Next.js and PostgreSQL.

## Features

- ⚡ **Lightning Fast** - Optimized for speed
- 🔒 **Secure** - Password hashing, IP hashing, rate limiting, XSS protection
- 📊 **Analytics** - Track clicks with detailed logs
- 🔗 **Custom Short Codes** - Create memorable short URLs (authenticated users)
- ⏰ **Expiry Dates** - Set expiration for your links
- 👤 **User Accounts** - Save and manage your URLs
- 🔑 **API Access** - Full REST API with API key authentication
- 📚 **API Documentation** - Built-in API docs at `/api/v1/docs`

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: NextAuth.js + API Keys
- **Styling**: Tailwind CSS

## Quick Start

### 1. Prerequisites

- Node.js 18+
- PostgreSQL database
- npm or yarn

### 2. Environment Setup

```bash
# Copy the environment template
cp .env.template .env

# Edit .env with your database credentials
# Example DATABASE_URL:
# DATABASE_URL="postgresql://user:password@localhost:5432/qxoo_db?schema=public"
```

### 3. Automatic Setup

```bash
# Run the setup script
./setup.sh
```

Or manually:

```bash
# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Push database schema (creates tables automatically)
npm run db:push
```

### 4. Start Development Server

```bash
npm run dev
```

Your app will be available at `http://localhost:3000`

## Production Deployment

This project uses Next.js standalone output. After `npm run build`, the app is started with:

```bash
npm start
```

The build now copies `.next/static` and `public` into `.next/standalone` so the production server can serve Next.js chunks, CSS, fonts, and public assets correctly.

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `NEXTAUTH_URL` | Your app URL | Yes |
| `NEXTAUTH_SECRET` | Random secret for JWT | Yes |
| `APP_URL` | Public app URL | Yes |
| `RATE_LIMIT_IP` | Max requests per minute for IPs | No (default: 100) |
| `RATE_LIMIT_USER` | Max requests per minute for users | No (default: 1000) |
| `BCRYPT_SALT_ROUNDS` | Password hashing rounds | No (default: 12) |
| `IP_HASH_SALT` | Salt for IP hashing | Yes |
| `ENABLE_ANALYTICS` | Enable click tracking | No (default: true) |

## API Documentation

The full API documentation is available at `/api/v1/docs` when running the application.

### Authentication

All API requests (except creating anonymous short URLs) require authentication via API key:

```bash
# Header option 1:
Authorization: Bearer <your_api_key>

# Header option 2:
X-API-Key: <your_api_key>
```

Get your API key from the dashboard after signing up.

### API Endpoints

#### Create Short URL
```http
POST /api/v1/shorten
Content-Type: application/json
Authorization: Bearer <api_key>

{
  "url": "https://example.com/very-long-url",
  "customCode": "mylink",
  "expiresInDays": 30,
  "maxClicks": 100
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "shortCode": "mylink",
    "shortUrl": "https://qxoo.in/mylink",
    "longUrl": "https://example.com/very-long-url",
    "expiresAt": "2024-12-31T00:00:00Z",
    "maxClicks": 100,
    "clicks": 0,
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

#### List User URLs
```http
GET /api/v1/urls?page=1&limit=20&active=true
Authorization: Bearer <api_key>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "urls": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "totalPages": 5,
      "hasMore": true
    }
  }
}
```

#### Get URL Details
```http
GET /api/v1/urls/:id
Authorization: Bearer <api_key>
```

#### Update URL
```http
PATCH /api/v1/urls/:id
Content-Type: application/json
Authorization: Bearer <api_key>

{
  "isActive": false,
  "expiresAt": "2024-12-31T00:00:00Z",
  "maxClicks": 500
}
```

#### Delete URL
```http
DELETE /api/v1/urls/:id
Authorization: Bearer <api_key>
```

#### Bulk Delete URLs
```http
DELETE /api/v1/urls
Content-Type: application/json
Authorization: Bearer <api_key>

{
  "ids": ["id1", "id2", "id3"]
}
```

#### Get Analytics
```http
GET /api/v1/analytics?urlId=optional&startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <api_key>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "totalUrls": 10,
      "activeUrls": 8,
      "totalClicks": 1500,
      "averageClicksPerUrl": 150
    },
    "topUrls": [...],
    "clicksOverTime": [...],
    "clicksByCountry": [...]
  }
}
```

#### Get User Info
```http
GET /api/v1/user
Authorization: Bearer <api_key>
```

#### Regenerate API Key
```http
POST /api/v1/user?action=regenerate-api-key
Content-Type: application/json
Authorization: Bearer <api_key>

{
  "password": "your_current_password"
}
```

### Rate Limiting

- **Anonymous**: 100 requests per minute per IP
- **Authenticated**: 1000 requests per minute per user

Rate limit headers are included in all responses:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 2024-01-01T00:01:00Z
```

### Error Codes

| Code | Description | HTTP Status |
|------|-------------|-------------|
| `UNAUTHORIZED` | Invalid or missing API key | 401 |
| `MISSING_URL` | URL not provided | 400 |
| `INVALID_URL` | URL is invalid or blocked | 400 |
| `AUTH_REQUIRED` | Authentication needed | 401 |
| `CODE_EXISTS` | Custom code already taken | 409 |
| `NOT_FOUND` | Resource not found | 404 |
| `RATE_LIMITED` | Too many requests | 429 |
| `INTERNAL_ERROR` | Server error | 500 |

## Security Features

- **Rate Limiting**: IP and user-based rate limiting
- **Password Security**: bcrypt with 12+ salt rounds
- **IP Privacy**: IP addresses are hashed with salt
- **XSS Protection**: Input sanitization
- **URL Validation**: Malicious URL blocklist
- **Auth**: JWT tokens + API keys
- **Security Headers**: HSTS, CSP, X-Frame-Options

## Production Deployment

### Build for Production

```bash
npm run build
```

### Database Migration (Production)

```bash
npx prisma migrate deploy
```

### Recommended Hosting

- **Vercel**: For Next.js frontend
- **Railway/Supabase**: For PostgreSQL database
- **Cloudflare**: For DNS and additional security

## Project Structure

```
my-app/
├── app/
│   ├── api/
│   │   ├── v1/           # API routes (REST API)
│   │   │   ├── shorten/  # Create/lookup short URLs
│   │   │   ├── urls/     # URL management
│   │   │   ├── analytics/# Analytics data
│   │   │   ├── user/     # User & API key management
│   │   │   └── docs/     # API documentation
│   │   ├── auth/[...nextauth]/  # Session auth
│   │   ├── register/     # User registration
│   │   ├── shorten/      # Web UI shorten endpoint
│   │   └── user/         # Web UI user endpoints
│   ├── [code]/           # Redirect handler
│   ├── dashboard/        # User dashboard
│   ├── login/            # Login page
│   ├── register/         # Register page
│   └── page.tsx          # Home page
├── components/           # React components
├── lib/
│   ├── db.ts            # Prisma client
│   ├── auth.ts          # NextAuth config
│   ├── security.ts      # Security utilities
│   └── api-auth.ts      # API key auth
├── prisma/
│   └── schema.prisma    # Database schema
└── .env                 # Environment variables
```

## License

MIT License
