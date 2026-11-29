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

| Command               | What it does                                                                       |
| --------------------- | ---------------------------------------------------------------------------------- |
| `npm run docs`        | Serves only the Swagger UI . No database, RabbitMQ or `.env` needed.               |
| `npm run docs:export` | Generates `docs/openapi.yaml` (import it in Postman or https://editor.swagger.io). |
| `npm run dev`         | The full API also serves the docs (disabled when `NODE_ENV=production`).           |

Re-run `npm run docs:export` and commit `docs/openapi.yaml` after changing any file in `docs/swagger/`.

To try protected routes in Swagger UI: call `POST /api/auth/login`, copy the `token`, click **Authorize** and paste it (without `Bearer `). The **Try it out** button only works when the full API is running.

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

| Base path               | Description                                                 |
| ----------------------- | ----------------------------------------------------------- |
| `/api/v1/auth`          | Register, login, logout, email verification, password reset |
| `/api/v1/users`         | Account management, personnel (admin), ban / unban          |
| `/api/v1/post`          | Lost and found posts                                        |
| `/api/v1/posts/search`  | Search, autocomplete, itinerary search                      |
| `/api/v1/match`         | Automatic match tickets                                     |
| `/api/v1/restitution`   | Meeting, deposit and hand-over flow                         |
| `/api/v1/report`        | Post reports                                                |
| `/api/v1/moderation`    | Admin moderation of posts and users                         |
| `/api/v1/notifications` | In-app notifications                                        |
