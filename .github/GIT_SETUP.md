# Git Setup for Monorepo

This guide explains how to set up and use Git in this monorepo.

## Initial Setup

### 1. Initialize Git Repository

```bash
# From the root of the monorepo
git init

# Set up commit message template (optional but recommended)
git config commit.template .gitmessage
```

### 2. Configure Git User (if not already set globally)

```bash
git config user.name "Your Name"
git config user.email "your.email@example.com"
```

### 3. Initial Commit

```bash
# Stage all files
git add .

# Create initial commit
git commit -m "chore(root): initial monorepo setup"
```

## Monorepo Git Best Practices

### Commit Message Format

We use conventional commits with scope to indicate which package changed:

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Examples:**
- `feat(application): add user authentication`
- `fix(data-service): resolve database connection timeout`
- `chore(shared-packages): update utility functions`
- `docs(root): update README with setup instructions`

**Scopes:**
- `application` - Changes to packages/application
- `data-service` - Changes to packages/data-service
- `shared-packages` - Changes to packages/shared-packages
- `root` - Changes to root-level configs (tsconfig, biome, etc.)

### What Gets Committed

✅ **Commit:**
- Source code (`src/`, `tests/`)
- Configuration files (`package.json`, `tsconfig.json`, `biome.json`, etc.)
- Documentation (`README.md`, `.md` files)
- Lock files (`bun.lockb`) - for consistency across environments
- Type definition files (`.d.ts`)

❌ **Don't Commit:**
- `node_modules/` (ignored)
- `dist/` and `build/` outputs (ignored)
- `.env` files (ignored)
- `.wrangler/` directory (ignored)
- IDE-specific files (`.vscode/`, `.idea/`) - unless team-shared configs

### Branching Strategy

Recommended workflow:

```bash
# Main branch
main  # or master

# Feature branches
feature/package-name/feature-name
# Example: feature/application/user-auth

# Bug fix branches
fix/package-name/bug-description
# Example: fix/data-service/connection-timeout

# Hotfix branches
hotfix/package-name/issue
```

### Working with Multiple Packages

When making changes across packages:

```bash
# Stage changes in specific package
git add packages/application/
git add packages/shared-packages/

# Or stage all changes
git add .

# Commit with appropriate scope
git commit -m "feat(application,shared-packages): add shared auth utilities"
```

### Viewing Changes by Package

```bash
# See what changed in a specific package
git diff packages/application/

# See commit history for a package
git log -- packages/application/

# See files changed in last commit for a package
git show --name-only -- packages/application/
```

## Git Hooks (Optional)

Consider setting up pre-commit hooks to ensure code quality:

```bash
# Install husky or similar tool
bun add -D husky

# Set up pre-commit hook
npx husky init
```

Example pre-commit hook (`.husky/pre-commit`):
```bash
#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

bun run lint
bun run typecheck
```

## Remote Repository Setup

### Add Remote

```bash
# Add remote repository
git remote add origin <your-repo-url>

# Verify remote
git remote -v
```

### Push to Remote

```bash
# Push main branch
git push -u origin main

# Or if using master
git push -u origin master
```

## Useful Git Commands for Monorepos

```bash
# See status of all packages
git status

# Check which package files changed
git diff --name-only

# See commits affecting a specific package
git log --oneline -- packages/application/

# Create a tag for a release
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin v1.0.0

# Stash changes (useful when switching branches)
git stash
git stash pop
```

## Troubleshooting

### Large Files

If you accidentally commit large files:

```bash
# Remove from history (use with caution)
git filter-branch --tree-filter 'rm -f path/to/large-file' HEAD
```

### Line Ending Issues

The `.gitattributes` file should handle this automatically, but if you encounter issues:

```bash
# Refresh line endings
git add --renormalize .
```

### Merge Conflicts

When resolving conflicts in a monorepo:

1. Identify which package(s) have conflicts
2. Resolve conflicts package by package
3. Test each package after resolving
4. Commit the resolution


