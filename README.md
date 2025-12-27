# Task Scheduler - Notification Backend Service

A robust, scalable notification backend service built with NestJS that handles multi-channel notifications (Email, SMS, Push) through event-driven architecture with job queue processing, automatic retries, and comprehensive delivery logging.

## ✨ Features

- **Multi-Channel Delivery** — Send notifications via Email (SendGrid), SMS (Twilio), and Push notifications (Firebase)
- **Event-Driven Architecture** — Trigger notifications based on application events (signup, password reset, orders, etc.)
- **Job Queue Processing** — Background processing with Bull/Redis for reliability and scalability
- **Automatic Retries** — Configurable retry logic with exponential backoff for failed deliveries
- **Delivery Logging** — Complete audit trail of all delivery attempts for monitoring and debugging
- **Mock Mode** — Built-in mock providers for development without external service credentials
- **Statistics Dashboard** — Real-time stats on notification status and queue health

---

## 🏗️ Architecture Overview

```mermaid
flowchart TB
    subgraph Client["Client Applications"]
        API[REST API Request]
    end

    subgraph NestJS["NestJS Application"]
        subgraph Controllers["Controllers"]
            EC[Events Controller]
            NC[Notifications Controller]
        end

        subgraph Services["Services"]
            ES[Events Service]
            NS[Notifications Service]
        end

        subgraph Queue["Bull Queue Layer"]
            NP[Notification Producer]
            NPR[Notification Processor]
        end

        subgraph Providers["Notification Providers"]
            PF[Provider Factory]
            EP[Email Provider<br/>SendGrid]
            SP[SMS Provider<br/>Twilio]
            PP[Push Provider<br/>Firebase]
        end
    end

    subgraph External["External Services"]
        SG[SendGrid API]
        TW[Twilio API]
        FB[Firebase FCM]
    end

    subgraph Storage["Data Storage"]
        PG[(PostgreSQL<br/>Notifications & Logs)]
        RD[(Redis<br/>Job Queue)]
    end

    API --> EC & NC
    EC --> ES
    NC --> NS
    ES & NS --> NP
    NP --> RD
    RD --> NPR
    NPR --> PF
    PF --> EP & SP & PP
    EP --> SG
    SP --> TW
    PP --> FB
    ES & NS --> PG
    NPR --> PG
```

---

## 📦 Notification Flow

```mermaid
sequenceDiagram
    participant Client
    participant EventsController
    participant EventsService
    participant Database
    participant NotificationProducer
    participant Redis
    participant NotificationProcessor
    participant Provider
    participant ExternalAPI

    Client->>EventsController: POST /events (eventType, payload)
    EventsController->>EventsService: emitEvent()
    EventsService->>EventsService: Determine channels & template
    EventsService->>Database: Create Notification (status: QUEUED)
    EventsService->>NotificationProducer: addNotificationJob()
    NotificationProducer->>Redis: Add to Bull Queue
    NotificationProducer-->>EventsController: Return jobId
    EventsController-->>Client: 202 Accepted

    Note over Redis,NotificationProcessor: Async Processing

    Redis->>NotificationProcessor: Process Job
    NotificationProcessor->>Database: Update status: PROCESSING
    NotificationProcessor->>Provider: send(payload)
    Provider->>ExternalAPI: API Call (SendGrid/Twilio/Firebase)
    ExternalAPI-->>Provider: Response
    Provider-->>NotificationProcessor: DeliveryResult
    NotificationProcessor->>Database: Create DeliveryLog
    NotificationProcessor->>Database: Update status: DELIVERED/FAILED
```

---

## 📁 Project Structure

```
src/
├── config/                 # Configuration module (environment variables)
├── database/               # Database connection setup (TypeORM + PostgreSQL)
├── events/                 # Event handling layer
│   ├── dto/                # Event DTOs
│   ├── event-types.ts      # Event type definitions
│   ├── events.controller.ts
│   ├── events.module.ts
│   └── events.service.ts   # Event-to-notification mapping logic
├── notifications/          # Notification management
│   ├── dto/                # Notification DTOs
│   ├── entities/           # TypeORM entities (Notification, DeliveryLog)
│   ├── types/              # Type definitions
│   ├── notifications.controller.ts
│   ├── notifications.module.ts
│   └── notifications.service.ts
├── providers/              # External provider integrations
│   ├── email.provider.ts   # SendGrid integration
│   ├── sms.provider.ts     # Twilio integration
│   ├── push.provider.ts    # Firebase FCM integration
│   ├── provider.factory.ts # Provider selection logic
│   └── provider.interface.ts
├── queue/                  # Job queue processing
│   ├── notification.producer.ts  # Adds jobs to queue
│   ├── notification.processor.ts # Processes jobs from queue
│   └── queue.module.ts
├── app.module.ts           # Root application module
└── main.ts                 # Application entry point
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18.x
- **PostgreSQL** >= 14.x
- **Redis** >= 6.x

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd task-scheduler

# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env
```

### Environment Configuration

Edit your `.env` file with the following variables:

```env
# Application
PORT=3000
NODE_ENV=development

# PostgreSQL Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=notifications
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres

# Redis (for Bull Queue)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# SendGrid (Email Provider)
SENDGRID_API_KEY=your_sendgrid_api_key
SENDGRID_FROM_EMAIL=noreply@yourapp.com

# Twilio (SMS Provider)
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# Push Notifications (Firebase - optional)
FIREBASE_PROJECT_ID=
FIREBASE_PRIVATE_KEY=
FIREBASE_CLIENT_EMAIL=
```

> **Note:** If credentials start with `mock` or are not provided, the system automatically uses mock providers that simulate delivery without calling external APIs.

### Running the Application

```bash
# Development mode (with hot reload)
npm run start:dev

# Production build
npm run build
npm run start:prod
```

---

## 📡 API Reference

### Events API

Trigger notifications based on application events.

#### Emit Event
```http
POST /events
Content-Type: application/json

{
  "eventType": "signup",
  "userId": "user-123",
  "email": "user@example.com",
  "phone": "+1234567890",
  "data": {
    "name": "John Doe"
  }
}
```

#### Convenience Endpoints
| Endpoint | Description |
|----------|-------------|
| `POST /events/signup` | User registration event |
| `POST /events/password-reset` | Password reset request |
| `POST /events/order-confirmation` | Order confirmation |
| `GET /events/types` | List all supported event types |

### Supported Event Types

| Event Type | Channels Used | Description |
|------------|---------------|-------------|
| `signup` | Email, Push | New user registration |
| `password_reset` | Email only | Password reset request |
| `email_verification` | Email only | Email verification |
| `order_confirmation` | Email, SMS, Push | Order placed |
| `payment_success` | Email, SMS, Push | Payment completed |
| `payment_failed` | Email, SMS, Push | Payment failed |
| `security_alert` | Email only | Security warning |
| `account_deactivated` | Email | Account disabled |
| `marketing` | Email | Promotional content |

### Notifications API

Direct notification management.

#### Send Direct Notification
```http
POST /notifications
Content-Type: application/json

{
  "userId": "user-123",
  "channel": "email",
  "to": "user@example.com",
  "subject": "Hello!",
  "body": "This is a direct notification."
}
```

#### Get Notification Status
```http
GET /notifications/:id
```

#### Get Delivery Logs
```http
GET /notifications/:id/logs
```

#### Get User Notifications
```http
GET /notifications/user/:userId
```

#### Get Statistics
```http
GET /notifications/stats
```

Response:
```json
{
  "total": 150,
  "byStatus": {
    "delivered": 120,
    "failed": 5,
    "queued": 25
  },
  "byChannel": {
    "email": 100,
    "sms": 30,
    "push": 20
  },
  "queue": {
    "waiting": 10,
    "active": 2,
    "completed": 138,
    "failed": 5
  }
}
```

---

## 🔄 Queue Configuration

The notification queue is powered by Bull with Redis. Jobs are configured with:

| Setting | Value | Description |
|---------|-------|-------------|
| Attempts | 3 | Maximum retry attempts |
| Backoff Type | Exponential | Delay strategy between retries |
| Initial Delay | 1000ms | First retry delay |
| Remove on Complete | true | Clean up successful jobs |

---

## 🧪 Development & Testing

```bash
# Run unit tests
npm run test

# Run tests with coverage
npm run test:cov

# Run e2e tests
npm run test:e2e

# Lint code
npm run lint

# Format code
npm run format
```

---

## 🛠️ Tech Stack

| Technology | Purpose |
|------------|---------|
| [NestJS](https://nestjs.com/) | Backend framework |
| [TypeORM](https://typeorm.io/) | Database ORM |
| [PostgreSQL](https://www.postgresql.org/) | Primary database |
| [Bull](https://github.com/OptimalBits/bull) | Job queue |
| [Redis](https://redis.io/) | Queue storage |
| [SendGrid](https://sendgrid.com/) | Email delivery |
| [Twilio](https://www.twilio.com/) | SMS delivery |
| [Firebase](https://firebase.google.com/) | Push notifications |

---

## 📄 License

This project is private and unlicensed.
