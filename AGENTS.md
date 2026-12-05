# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a small Node.js/Express application. `server.js` wires the HTTP app and routes; `routes/` contains API endpoints; `lib/` holds business logic for orders, inventory, pricing, tax, customers’ ledger, invoices, and reports. Browser assets live in `public/` (`css/`, `js/`), configuration is in `config.js`, and the JSON-backed store is under `data/`. `docs/architecture.svg` describes the architecture. There is no separate test directory currently.

## Build, Test, and Development Commands

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` runs the server on port 3000, or on the port set by `PORT`.
- `node server.js` is equivalent to `npm start`.

There is no build step. The `npm test` script is a placeholder that exits with an error; do not treat it as a passing test suite. Run the app locally and exercise the affected UI or API paths when making changes.

## Coding Style & Naming Conventions

Follow the existing CommonJS style (`require`/`module.exports`) and two-space indentation. Use the project’s established naming: lowercase, hyphen-free module filenames (for example, `lib/inventory.js`), camelCase variables and functions, and descriptive route paths. Keep HTTP handling in `routes/` and reusable business rules in `lib/`. No formatter or linter is configured, so keep changes consistent with nearby code.

## Testing Guidelines

No test framework or coverage requirement is configured. For changes involving business logic, verify representative valid and invalid inputs, and check relevant JSON API responses or invoice rendering manually. If adding tests, place them in a clearly named `test/` directory and document how to run them.

## Commit & Pull Request Guidelines

Git history is not available in this checkout, so no repository-specific commit convention could be confirmed. Use concise imperative commit subjects, such as `Handle missing customer in reports`. Pull requests should describe the behavior change, list verification performed, link related work when applicable, and include screenshots for visible UI changes.

## Security & Configuration

Do not commit credentials or real customer data. `config.js` contains an admin key and business settings; move secrets to environment configuration before deploying. Treat `data/db.json` as application data, and avoid committing local or sensitive edits.
