# HookRelay — Reliable Webhook Delivery Platform

**HookRelay** is a backend webhook delivery platform that allows organizations to register webhook endpoints and receive event notifications reliably through asynchronous processing.

It uses Redis and BullMQ to process webhook deliveries in the background, with automatic retries, exponential backoff, HMAC-SHA256 signatures, and manual replay of failed deliveries.

**Live API:** https://hookrelay-z5o7.onrender.com  
**Health Check:** https://hookrelay-z5o7.onrender.com/api/health  
**GitHub:** https://github.com/nakultiwari10/HookRelay

---

## Features

- **Authentication:** User registration and login using JWT-based authentication.
- **Multi-tenant Organizations:** Users can create organizations and manage their resources.
- **Webhook Management:** Register and manage webhook endpoints.
- **Event Management:** Create and store events associated with organizations.
- **Asynchronous Processing:** Redis and BullMQ handle background webhook delivery jobs.
- **Background Worker:** A separate Node.js worker processes delivery jobs.
- **Automatic Retries:** Failed deliveries are retried using exponential backoff.
- **HMAC Signatures:** Webhook requests include HMAC-SHA256 signatures for authenticity verification.
- **Delivery Tracking:** Track delivery status, attempts, HTTP response status, and errors.
- **Manual Replay:** Retry eligible failed deliveries manually.
- **Idempotency Support:** Delivery requests include an idempotency key to help receiving systems prevent duplicate processing.

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend API |
| MongoDB Atlas | Persistent database |
| Mongoose | MongoDB object modeling |
| Redis | Queue storage |
| BullMQ | Background job processing |
| ioredis | Redis connection |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Crypto | HMAC signatures |
| Render | Backend deployment |
| Upstash | Managed Redis |

## Architecture

```text
                  Client / Postman
                         |
                         | HTTPS Request
                         v
                 Render - Express API
                         |
                  JWT Authentication
                         |
                         v
                    Controllers
                         |
             +-----------+-----------+
             |                       |
             v                       v
        MongoDB Atlas           Create Delivery
        Store Event             Records
             |                       |
             +-----------+-----------+
                         |
                         v
                   BullMQ Queue
                         |
                         v
                   Upstash Redis
                         |
                         v
                Background Worker
                         |
                 Fetch Event Data
                         |
                 Generate HMAC
                         |
                         v
                Webhook HTTP POST
                         |
                         v
              Customer's Endpoint
                         |
                         v
                Update Delivery
                Status in MongoDB
```

### Event Delivery Flow

1. A client sends an authenticated request to create an event.
2. Express receives the request and JWT middleware verifies the user.
3. The event controller validates organization membership.
4. The event is stored in MongoDB.
5. HookRelay creates a delivery record for each active webhook.
6. A BullMQ job is added for each delivery.
7. BullMQ stores and manages the jobs using Redis.
8. The background worker picks up a job.
9. The worker fetches the event and webhook details from MongoDB.
10. It generates an HMAC-SHA256 signature and sends an HTTP POST request to the registered endpoint.
11. The delivery status is updated based on the response.
12. Failed jobs are retried automatically according to the configured retry policy.

## Project Structure

```text
HookRelay/
│
├── controllers/
│   ├── user.controller.js
│   ├── auth.controller.js
│   ├── organization.controller.js
│   ├── webhook.controller.js
│   ├── event.controller.js
│   └── delivery.controller.js
│
├── models/
│   ├── user.js
│   ├── organization.js
│   ├── webhook.js
│   ├── event.js
│   └── delivery.js
│
├── src/
│   ├── config/
│   │   ├── db.js
│   │   └── redis.js
│   │
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js
│   │   └── notFound.middleware.js
│   │
│   ├── queues/
│   │   └── webhook.queue.js
│   │
│   ├── workers/
│   │   └── webhook.worker.js
│   │
│   ├── routes/
│   │   ├── health.routes.js
│   │   ├── user.routes.js
│   │   ├── auth.routes.js
│   │   ├── organization.routes.js
│   │   ├── webhook.routes.js
│   │   ├── event.routes.js
│   │   └── delivery.routes.js
│   │
│   ├── app.js
│   ├── server.js
│   └── worker.js
│
├── .env.example
├── .gitignore
├── package.json
└── package-lock.json
```

## Getting Started

### Prerequisites

- Node.js
- MongoDB database
- Redis instance
- npm

### 1. Clone the repository

```bash
git clone https://github.com/nakultiwari10/HookRelay.git
cd HookRelay
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the root directory.

```env
PORT=8000

MONGO_URI=your_mongodb_connection_string

REDIS_URL=your_redis_connection_url

JWT_SECRET=your_jwt_secret

JWT_EXPIRES_IN=1d
```

Add any other environment variables required by your current configuration.

Never commit your `.env` file or expose credentials publicly.

### 4. Start the API server

```bash
npm run dev
```

### 5. Start the background worker

Open another terminal:

```bash
npm run worker:dev
```

Alternatively, run both processes together:

```bash
npm start
```

The API runs on:

```text
http://localhost:8000
```

## API Endpoints

All protected endpoints require a JWT access token.

Use the following authorization header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get authenticated user |

### Organizations

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/organizations` | Create an organization |
| GET | `/api/organizations` | Get user's organizations |

### Webhooks

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/webhooks` | Register a webhook |
| GET | `/api/webhooks` | Get webhooks |

### Events

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/events` | Create an event |
| GET | `/api/events` | Get events |

### Deliveries

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/deliveries` | Get delivery records |
| POST | `/api/deliveries/:id/replay` | Replay a failed delivery |

*Note: Check the corresponding route files for the exact request parameters and any additional routes.*

## Example: Create an Event

**Request**

```http
POST /api/events
Content-Type: application/json
Authorization: Bearer YOUR_JWT_TOKEN
```

**Request Body**

```json
{
  "organizationId": "YOUR_ORGANIZATION_ID",
  "eventType": "order.created",
  "payload": {
    "orderId": "ORD500",
    "amount": 2500,
    "customer": "Nakul"
  }
}
```

The API stores the event, creates delivery records for active webhooks, and schedules background jobs through BullMQ.

## Reliability and Security

### Automatic Retries

Failed webhook deliveries are retried automatically using BullMQ.

The retry configuration supports four total attempts with exponential backoff.

Example retry delays:

```text
Attempt 1 -> Initial request
Attempt 2 -> After approximately 1 second
Attempt 3 -> After approximately 2 seconds
Attempt 4 -> After approximately 4 seconds
```

### HMAC-SHA256 Signatures

Each outgoing webhook request includes a signature generated using the registered webhook secret.

Header example:

```http
X-HookRelay-Signature: sha256=<signature>
```

The receiving application can independently calculate and verify the signature to confirm that the request came from a trusted sender.

### Idempotency

Webhook requests include an `Idempotency-Key` header so receiving applications can identify repeated delivery attempts.

The receiving application should persist and enforce idempotency keys to avoid processing the same logical event more than once.

### Delivery Tracking

Each delivery record tracks:

- Delivery status
- Number of attempts
- HTTP response status
- Last error
- Successful delivery timestamp

## Deployment

HookRelay uses the following cloud services:

| Service | Responsibility |
|---|---|
| Render | Hosts the Express API and worker processes |
| MongoDB Atlas | Stores application data |
| Upstash Redis | Stores BullMQ queue data |
| GitHub | Source code and version control |

The API and worker are started as separate Node.js processes within the same Render Web Service using `concurrently`.

The application is configured to start both processes using:

```json
"start": "concurrently -k \"node src/server.js\" \"node src/worker.js\""
```

Environment variables are configured through the Render dashboard rather than committed to GitHub.

### Live Health Check

```text
https://hookrelay-z5o7.onrender.com/api/health
```

A successful response indicates that the API is running and the database connection is available.

## Current Deployment Limitation

The project currently uses Render's free Web Service.

- The service can spin down after a period of inactivity.
- The API and worker run in the same service.
- Background jobs may wait while the service is sleeping.
- A dedicated always-on background worker would be a future deployment improvement.

## Future Improvements

- Dedicated background worker deployment.
- Stronger SSRF protection for registered webhook URLs.
- Rate limiting and abuse protection.
- Pagination and filtering for event and delivery APIs.
- Improved monitoring and delivery analytics.
- More comprehensive automated testing.

## Author

**Nakul Tiwari**

Computer Science and Engineering  
MNNIT Allahabad

GitHub: https://github.com/nakultiwari10

---

**HookRelay — Reliable, asynchronous webhook delivery.**