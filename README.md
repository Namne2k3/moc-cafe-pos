# Mộc Café POS

A Vietnamese point-of-sale system for a single café. Guests order from a table QR code, baristas follow the preparation queue, and cashiers reconcile payments at the end of a shift. The shop server runs on the local network so counter and kitchen devices can keep working during an internet outage.

![Sales screen with sample orders](docs/screens/ban-hang.png)

## Run the demo

Use Node.js 24.24.0, npm and Docker Compose v2 on a development machine with ports 55435, 56389 and 4291 available.

```sh
npm ci
npm run setup
npm run build
npm run start:demo
```

Open [the sample café](http://127.0.0.1:4291). The demo signs you in locally and uses a separate database with sample sales. Try adding a drink to a table, advancing it through preparation and settling the bill. The interface and operating guides are in Vietnamese.

Setup creates local credentials in an ignored `.env` and starts PostgreSQL and Redis. Keep the demo on loopback. This repository contains the POS application only. Its standalone mode runs without a deployment service.

## How an order moves through the system

1. The [React client](apps/web/src) sends an order using [shared TypeScript contracts](packages/shared/src). A retry reuses the same idempotency key.
2. The [NestJS API](apps/api/src) checks permissions and business rules. PostgreSQL stores the order and its line items. Redis supports live updates and rate limits.
3. Preparation, payment and inventory changes feed the shift report. Review the [schema diagrams](docs/database/erd/) and [migrations](db/migrations) alongside the [architecture guide](docs/KIEN-TRUC.md).

![Sales and operations dashboard](docs/screens/tong-quan.png)

## Verification

Run `npm test` for unit tests. For integration and browser checks, run setup first, install Chromium with `npx playwright install chromium` and run `npm run verify`. Keep the test database separate from production.

## Account recovery

For a standalone installation, see [email verification](docs/TAI-KHOAN.md) and [backup and restore](docs/KHOI-PHUC.md). An authorized local administrator can run `npm run owner:recover -- --confirm-reset` after building. This revokes owner sessions and writes recovery information to a private local file. Never include that file in a bug report.
