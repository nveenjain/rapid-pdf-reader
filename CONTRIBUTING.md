# Contributing to Rapid PDF Reader

First off, thank you for considering contributing to Rapid PDF Reader! 🎉

This document provides guidelines and steps for contributing. Following these guidelines helps communicate that you respect the time of the developers managing this project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Pull Request Process](#pull-request-process)
- [Style Guidelines](#style-guidelines)
- [Testing](#testing)

## Code of Conduct

By participating in this project, you agree to maintain a welcoming, inclusive, and harassment-free environment. Be kind, be respectful, and focus on constructive feedback.

## Getting Started

### Types of Contributions

There are many ways to contribute:

- 🐛 **Bug fixes** — Found a bug? We'd love a fix!
- ✨ **New features** — Have an idea? Let's discuss it first
- 📖 **Documentation** — Typos, clarifications, examples
- ⚠️ **Tests** — More test coverage is always welcome
- 🎨 **Design** — UI/UX improvements
- 🌍 **Translations** — Help us reach more readers

### Before You Start

1. **Check existing issues** — Someone might already be working on it
2. **Open an issue first** — For major changes, discuss before coding
3. **Claim an issue** — Comment to let others know you're working on it

## Development Setup

### Prerequisites

- Node.js 18.17 or later
- npm (comes with Node.js)
- Git

### Setup Steps

1. **Fork the repository** on GitHub

2. **Clone your fork**
   ```bash
   git clone https://github.com/YOUR_USERNAME/rapid-pdf-reader.git
   cd rapid-pdf-reader
   ```

3. **Add upstream remote**
   ```bash
   git remote add upstream https://github.com/ORIGINAL_OWNER/rapid-pdf-reader.git
   ```

4. **Install dependencies**
   ```bash
   npm install
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

6. **Open your browser** at [http://localhost:3000](http://localhost:3000)

### Useful Commands

```bash
npm run dev          # Start dev server with hot reload
npm run build        # Build for production
npm run lint         # Check for linting errors
npm run typecheck    # Run TypeScript type checking
npm run test         # Run test suite
npm run test:ui      # Run tests with interactive UI
npm run test:coverage # Run tests with coverage report
```

## Making Changes

### Branch Naming

Create a descriptive branch name:

```bash
git checkout -b feature/add-bookmark-support
git checkout -b fix/pdf-loading-crash
git checkout -b docs/improve-readme
```

Prefixes:
- `feature/` — New features
- `fix/` — Bug fixes
- `docs/` — Documentation
- `refactor/` — Code refactoring
- `test/` — Adding tests
- `chore/` — Maintenance tasks

### Commit Messages

Write clear, concise commit messages:

```
Add: bookmark support for PDF documents

- Implement BookmarkStore with Zustand
- Add bookmark UI in sidebar
- Persist bookmarks to localStorage

Closes #123
```

Format:
- **First line**: Brief summary (50 chars or less)
- **Body**: Detailed explanation if needed
- **Footer**: Reference issues with `Closes #123` or `Fixes #456`

Prefixes for first line:
- `Add:` — New feature
- `Fix:` — Bug fix
- `Update:` — Improvement to existing feature
- `Remove:` — Removing code/feature
- `Refactor:` — Code restructuring
- `Docs:` — Documentation only
- `Test:` — Adding/updating tests

### Keep Changes Focused

- One feature/fix per pull request
- Keep PRs reasonably sized (under 500 lines when possible)
- Split large changes into multiple PRs

## Pull Request Process

### Before Submitting

1. **Sync with upstream**
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Run all checks**
   ```bash
   npm run lint
   npm run typecheck
   npm run test
   ```

3. **Test your changes** manually in the browser

4. **Update documentation** if needed

### Submitting

1. **Push your branch**
   ```bash
   git push origin feature/your-feature
   ```

2. **Open a Pull Request** on GitHub

3. **Fill out the PR template** with:
   - What changes were made
   - Why they were made
   - How to test them
   - Screenshots (for UI changes)

### After Submitting

- **Respond to feedback** promptly
- **Make requested changes** in new commits
- **Don't force-push** after review has started
- **Squash commits** when merging (maintainers will help)

## Style Guidelines

### TypeScript

- Use TypeScript for all new code
- Define types for props, state, and function parameters
- Avoid `any` — use `unknown` if type is truly unknown
- Export types from dedicated type files

### React

- Use functional components with hooks
- Keep components focused and composable
- Use custom hooks for reusable logic
- Prefer composition over prop drilling

### Formatting

We use ESLint and Prettier for code formatting:

```bash
npm run lint        # Check for issues
npm run lint --fix  # Auto-fix issues
```

Key rules:
- 2-space indentation
- Double quotes for JSX, single quotes elsewhere
- Trailing commas
- No semicolons (configured in Prettier)

### File Organization

```
src/
├── components/
│   └── feature-name/
│       ├── FeatureName.tsx      # Main component
│       ├── FeatureNameItem.tsx  # Sub-components
│       └── index.ts             # Exports
├── hooks/
│   └── useFeatureName.ts        # Custom hooks
├── lib/
│   └── feature-name/
│       ├── logic.ts             # Business logic
│       └── types.ts             # Types
└── stores/
    └── featureNameStore.ts      # Zustand store
```

## Testing

### Running Tests

```bash
npm run test              # Run all tests
npm run test:ui           # Interactive test UI
npm run test:coverage     # With coverage report
npm run test -- --watch   # Watch mode
```

### Writing Tests

- Place tests in `__tests__` folders or alongside code as `.test.ts(x)` files
- Test behavior, not implementation details
- Use descriptive test names: `it('should display error when PDF fails to load')`
- Mock external dependencies (PDF.js, Tesseract)

### Test Structure

```typescript
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

describe('ComponentName', () => {
  it('should render correctly', () => {
    render(<ComponentName />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('should handle user interaction', async () => {
    // ...
  });
});
```

## Questions?

- **General questions** — Open a [Discussion](https://github.com/nveenjain/rapid-pdf-reader/discussions)
- **Bug reports** — Open an [Issue](https://github.com/nveenjain/rapid-pdf-reader/issues)
- **Feature requests** — Start a [Discussion](https://github.com/nveenjain/rapid-pdf-reader/discussions/categories/ideas) first

---

Thank you for contributing! 🙏
