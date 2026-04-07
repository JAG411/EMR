# Start Concepts Monorepo

A TypeScript monorepo using Bun workspaces, Biome for linting/formatting, Vitest for testing, and Wrangler for Cloudflare Workers.

## Structure

```
.
├── packages/
│   ├── application/          # Main application package (Cloudflare Worker)
│   │   ├── src/
│   │   ├── tests/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vitest.config.ts
│   │   ├── biome.json
│   │   └── wrangler.jsonc
│   ├── data-service/         # Data service package (Cloudflare Worker)
│   │   ├── src/
│   │   ├── tests/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vitest.config.ts
│   │   ├── biome.json
│   │   └── wrangler.jsonc
│   └── shared-packages/      # Shared utilities and types
│       ├── src/
│       ├── tests/
│       ├── package.json
│       ├── tsconfig.json
│       ├── vitest.config.ts
│       └── biome.json
├── package.json              # Root workspace configuration
├── tsconfig.json             # Root TypeScript configuration
├── biome.json                # Root Biome configuration
└── vitest.config.ts          # Root Vitest configuration
```

## Getting Started

1. **Install dependencies:**
   ```bash
   bun install
   ```

2. **Run tests:**
   ```bash
   bun test
   ```

3. **Run linting:**
   ```bash
   bun run lint
   ```

4. **Format code:**
   ```bash
   bun run format
   ```

5. **Type check:**
   ```bash
   bun run typecheck
   ```

6. **Run development servers:**
   ```bash
   # Run all packages
   bun run dev
   
   # Or run a specific package
   cd packages/application && bun run dev
   cd packages/data-service && bun run dev
   ```

## Package Scripts

Each package has its own scripts:
- `dev` - Start development server (application & data-service only)
- `build` - Build the package
- `test` - Run tests
- `test:watch` - Run tests in watch mode
- `typecheck` - Type check without emitting files

## Workspace Dependencies

- `application` and `data-service` depend on `shared-packages`
- Use `workspace:*` protocol for internal dependencies



## Config

- Create empty D1 database in Cloudflare
- Populate .env in shared-packages
- Wrangler secret the Resend API key for application
- Change database name & ID in wrangler config in application
