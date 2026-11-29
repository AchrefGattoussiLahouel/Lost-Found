# Lost & Found — Mall & Shopping Spaces

A lost-and-found management and item-matching solution designed for shopping malls and retail spaces.

## Prerequisites

- Node.js 20+
- Docker and Docker Compose
- MongoDB
- RabbitMQ
- A [Resend](https://resend.com) API key (only needed to send verification and password reset emails)

## Getting Started

1. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Then fill in the values (see [Environment variables](#environment-variables)).

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Start infrastructure services**

   ```bash
   docker compose up -d
   ```

4. **Seed the catalog** (categories and places, required to create posts)

   ```bash
   npm run seed:catalog
   ```

5. **Run the application & matching worker** (in two terminals)
   ```bash
   npm run dev
   npm run worker:matching
   ```


## API documentation

The API is documented with OpenAPI 3. The source lives in `docs/swagger/` and is built from the same constants the API uses, so enums stay in sync.

| Command               | What it does                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------------- |
| `npm run docs`        | Serves only the Swagger UI . No database, RabbitMQ or `.env` needed.      |
| `npm run docs:export` | Generates `docs/openapi.yaml` (import it in Postman or https://editor.swagger.io).                             |
| `npm run dev`         | The full API also serves the docs (disabled when `NODE_ENV=production`). |

Re-run `npm run docs:export` and commit `docs/openapi.yaml` after changing any file in `docs/swagger/`.

To try protected routes in Swagger UI: call `POST /api/auth/login`, copy the `token`, click **Authorize** and paste it (without `Bearer `). The **Try it out** button only works when the full API is running.

## Postman

Import `docs/openapi.yaml` into Postman to get every endpoint as a collection.

## Scripts

| Script                                                                | Description                                   |
| --------------------------------------------------------------------- | --------------------------------------------- |
| `npm run dev`                                                         | Start the API with nodemon                    |
| `npm start`                                                           | Start the API                                 |
| `npm run worker:matching`                                             | Start the matching worker (consumes RabbitMQ) |
| `npm run seed:catalog`                                                | Seed categories and places                    |
| `npm run docs`                                                        | Serve the Swagger UI on its own               |
| `npm run docs:export`                                                 | Export `docs/openapi.yaml`                    |
| `npm run test:matching:consumer` / `:publisher` / `:flow` / `:direct` | Matching test scripts                         |

## API overview

| Base path            | Description                                                 |
| -------------------- | ----------------------------------------------------------- |
| `/api/auth`          | Register, login, logout, email verification, password reset |
| `/api/users`         | Account management, personnel (admin), ban / unban          |
| `/api/post`          | Lost and found posts                                        |
| `/api/posts/search`  | Search, autocomplete, itinerary search                      |
| `/api/match`         | Automatic match tickets                                     |
| `/api/restitution`   | Meeting, deposit and hand-over flow                         |
| `/api/report`        | Post reports                                                |
| `/api/moderation`    | Admin moderation of posts and users                         |
| `/api/notifications` | In-app notifications                                        |

### Roles

`MEMBRE` (default), `PERSONNEL` (staff) and `ADMIN`.

### Account lifecycle

`register` creates a `PENDING` account and emails a verification link. Only `ACTIVE` accounts can log in. Moderation sets `SUSPENDED`, and deleting an account anonymizes it (`DELETED`).

### Error format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "...",
    "retryable": false,
    "details": {}
  }
}
```

Validation errors return `422`, with `details` mapping each field to `[{ code, params }]`.

```

```
