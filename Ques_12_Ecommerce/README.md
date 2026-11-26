# Ques 12: Market Lane E-commerce Demo

This Express application stores products and orders in MongoDB, keeps a shopper's cart in a session, and sends card payments to Stripe Checkout in test mode. Seller routes require the credentials configured in `.env`.

## Setup

1. Make sure MongoDB is running locally, or use a MongoDB connection string.
2. In PowerShell, from this project directory, create your local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Edit `.env`:
   - Set `SESSION_SECRET` to a long random value.
   - Set `SELLER_USERNAME` and `SELLER_PASSWORD`.
   - Add your Stripe **test** secret key (`sk_test_...`) to `STRIPE_SECRET_KEY`.
   - Set `MONGODB_URI` if your database is not local.
4. Install and start the application:

   ```powershell
   npm install
   npm start
   ```

5. Open `http://localhost:3006`.

The shop and cart can be browsed without Stripe credentials. Checkout stays disabled until a test key is configured. To handle Stripe webhooks locally, set `STRIPE_WEBHOOK_SECRET` to the signing secret printed by Stripe CLI when forwarding events to `localhost:3006/webhooks/stripe`.

## Routes

- `GET /` — product catalog
- `POST /cart/add/:productId`, `GET /cart`, `POST /cart/update/:productId`, `POST /cart/remove/:productId` — cart management
- `POST /checkout`, `GET /checkout/success` — Stripe Checkout and payment verification
- `GET /orders` — paid orders from the current browser session
- `/seller/*` — authenticated seller product management
- `POST /webhooks/stripe` — Stripe payment event receiver

This is a local coursework demo: Express's default in-memory session store is used, and it should be replaced before production deployment.
