# Syncpack Usage Guide

Syncpack helps manage and synchronize dependency versions across your monorepo packages.

## Quick Commands

### Check for Issues
```bash
# List all dependencies and their versions
bunx syncpack list

# Check for version mismatches (doesn't fix, just reports)
bunx syncpack list-mismatches
```

### Fix Issues
```bash
# Automatically fix version mismatches
bunx syncpack fix-mismatches

# Format package.json files (organize dependencies)
bunx syncpack format
```

### Using NPM Scripts (Alternative)
```bash
# These use bunx under the hood
bun run deps:list
bun run deps:lint
bun run deps:fix
bun run deps:format
```

## Common Workflows

### 1. Check for Inconsistencies
```bash
bun run deps:lint
```
This will show you which dependencies have different versions across packages.

### 2. Fix All Mismatches
```bash
bun run deps:fix
```
This will automatically update all packages to use the same version for dependencies specified in the config.

### 3. List All Dependencies
```bash
bun run deps:list
```
Shows a comprehensive list of all dependencies across all packages.

### 4. Update a Specific Dependency
```bash
# Update a dependency in all packages
bunx syncpack set "vitest" "^3.0.5"

# Or update in specific packages
bunx syncpack set "vitest" "^3.0.5" --source "packages/application/package.json"
```

## Configuration

The `.syncpackrc.json` file defines:

1. **versionGroups**: Dependencies that should have the same version across all packages
   - Shared dev dependencies: `typescript`, `vitest`, `@biomejs/biome`, `@types/node`
   - Shared runtime dependencies: `drizzle-orm`, `better-sqlite3`, `react`, `react-dom`, `wrangler`

2. **semverGroups**: Rules for version ranges
   - Build tools use exact versions (no `^` or `~`)
   - Libraries use caret ranges (`^`)

## Example: Fixing Current Issues

To fix the current `vitest` and `drizzle-orm` inconsistencies:

```bash
# 1. Check what needs fixing
bun run deps:lint

# 2. Fix automatically (syncpack will use the highest version found)
bun run deps:fix

# 3. Or manually set versions
bunx syncpack set "vitest" "^3.0.5"
bunx syncpack set "drizzle-orm" "^0.45.1"
```

## Advanced Usage

### Filter by Package
```bash
# Only check specific packages
bunx syncpack list-mismatches --source "packages/application/package.json"
```

### Filter by Dependency Type
```bash
# Only check devDependencies
bunx syncpack list-mismatches --types dev

# Only check production dependencies
bunx syncpack list-mismatches --types prod
```

### Interactive Mode
```bash
# Interactive mode to choose which fixes to apply
bunx syncpack fix-mismatches --interactive
```

## Integration with CI

Add to your CI pipeline to prevent inconsistencies:

```yaml
# Example GitHub Actions
- name: Check dependency consistency
  run: bun run deps:lint
```

## Tips

1. **Run before commits**: Add `bun run deps:lint` to pre-commit hooks
2. **Fix after adding dependencies**: Run `bun run deps:fix` after adding new packages
3. **Review changes**: Always review what syncpack changes before committing
4. **Update config**: Add new shared dependencies to `versionGroups` in `.syncpackrc.json`

