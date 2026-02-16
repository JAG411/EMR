# Dependency Management in Monorepo

## Strategy

### 1. **Hoist Common Dependencies to Root**
   - **DevDependencies** that are used across multiple packages should be in the root `package.json`
   - Examples: `typescript`, `vitest`, `@biomejs/biome`, `@types/node`
   - Benefits: Single source of truth, easier updates, smaller node_modules

### 2. **Package-Specific Dependencies**
   - Only include dependencies in individual packages if:
     - They're only used by that package
     - They need different versions (rare, document why)
     - They're runtime dependencies (not devDependencies)

### 3. **Version Consistency Rules**
   - **Exact versions** (`1.2.3`) for:
     - Build tools (drizzle-kit, vite, etc.)
     - Critical dependencies where version matters
   - **Caret ranges** (`^1.2.3`) for:
     - Libraries that follow semver well
     - Dependencies that benefit from patch/minor updates
   - **Same version** across packages for:
     - Shared runtime dependencies (react, drizzle-orm, etc.)
     - Testing frameworks (vitest)
     - Type definitions (@types/*)

### 4. **Dependency Categories**

#### Root-Level (Shared DevDependencies)
- `typescript`
- `vitest`
- `@biomejs/biome`
- `@types/node`

#### Package-Level (Runtime Dependencies)
- Framework-specific deps (react, vite, etc.)
- Package-specific tools (wrangler, drizzle-kit where needed)

## Current Inconsistencies

### vitest
- ❌ Root: `^2.1.8`
- ❌ shared-packages: `^2.1.8`
- ❌ application: `^3.0.5`
- ❌ data-service: `^3.0.5`
- **Fix**: Move to root, use `^3.0.5` (latest)

### drizzle-orm
- ❌ application: `^0.45.0`
- ❌ shared-packages: `0.45.1` (exact)
- **Fix**: Use same version everywhere, prefer `^0.45.1` or exact `0.45.1`

### @biomejs/biome
- ✅ Mostly consistent (`2.2.4`)
- ⚠️ data-service uses `^2.2.4` (should be exact or moved to root)

## Tools for Managing Dependencies

### 1. **syncpack** (Recommended)
   - Detects and fixes version mismatches
   - Can enforce version groups
   - Works with Bun workspaces

### 2. **npm-check-updates** / **bunx up**
   - Update dependencies across packages
   - Check for outdated packages

### 3. **Manual Scripts**
   - Custom scripts to check for duplicates
   - CI checks to prevent inconsistencies

## Best Practices

1. **Regular Audits**: Run dependency checks in CI
2. **Document Exceptions**: If a package needs a different version, document why
3. **Update Strategy**: Update all packages together, test thoroughly
4. **Lock File**: Commit `bun.lock` to ensure consistent installs

