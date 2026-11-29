# Lost & Found — Mall & Shopping Spaces

A lost-and-found management and item-matching solution designed for shopping malls and retail spaces.

## Getting Started

1. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start infrastructure services**
   ```bash
   docker compose up -d
   ```

4. **Run the application & matching worker**
   ```bash
   npm run dev
   npm run worker:matching
   ```
