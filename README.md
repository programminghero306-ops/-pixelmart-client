# PixelMart

PixelMart is a premium digital marketplace web app (Next.js client) for discovering, buying, and selling digital products such as templates, UI kits, graphics, source code, and e-books. It connects to the PixelMart Express API and uses a modern dark glassmorphism UI.

## Live URL

- Client:[https://pixelmart-client-sigma.vercel.app](https://pixelmart-client-sigma.vercel.app)
- API: [https://pixelmart-server-80of.onrender.com](https://pixelmart-server-80of.onrender.com)
## Key Features

- **Premium UI/UX**: Dark indigo theme, violet-to-cyan gradients, glassmorphism cards, rounded-3xl styling, Framer Motion animations, responsive mobile-first layout.
- **Authentication**: Email/password + Google sign-in (Better Auth), role-based access (buyer/seller/admin), protected dashboard routes with reload-safe session handling.
- **Home & Discovery**: Hero, category strip, featured/trending/recent products, creators, reviews, and an **AI Product Finder** (`POST /ai/recommend`) with loading state, AI reasons, and fallback products.
- **Explore Marketplace**: Search, category, price, rating, file-type filters, sorting, URL-synced filters, pagination, skeletons, and empty states.
- **Product Details**: Gallery, seller info, tags/meta, related products, reviews (verified buyers), and purchase flow.
- **Cart & Checkout**: LocalStorage cart, checkout session via API, Stripe redirect, payment success/failure/cancel verification pages.
- **Buyer Dashboard**: Overview stats, purchases/download access, review management, profile update.
- **Seller Dashboard**: Stats/charts, add product (imgbb image upload), manage products, sales/earnings, reviews, profile/store info.
- **Admin Dashboard**: Platform stats/charts, users, seller applications, product moderation, orders, payments, review moderation.
- **API Proxy (CORS-safe browser calls)**: Same-origin Next.js route (`/api/home/*`) forwards requests to the Express API (`/api/v1/*`) including auth headers.

## Tech Stack / npm Packages

- **Framework**: `next`, `react`, `react-dom`, `typescript`
- **Auth**: `better-auth`, `mongodb`
- **UI/Styling**: `tailwindcss`, `@tailwindcss/postcss`, `postcss`, `autoprefixer`, `framer-motion`, `lucide-react`, `react-hot-toast`, `clsx`, `tailwind-merge`
- **Charts**: `recharts`
- **Utilities**: `dotenv`

## How to Run Locally

### Prerequisites

- Node.js 18+ (recommended)
- npm
- MongoDB database (for Better Auth)
- Running PixelMart Express API (local or deployed)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env.local` file in the project root (you can copy from `.env.example`) and set the required values:

```env
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=your_secret
DATABASE_URL=your_mongodb_connection_string
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
NEXT_PUBLIC_API_URL=http://localhost:5000
API_URL=http://localhost:5000
NEXT_PUBLIC_IMGBB_API_KEY=your_imgbb_api_key
```

> For local auth/JWT verification, `NEXT_PUBLIC_API_URL` should point to the same API environment that can verify the local Better Auth JWKS (`BETTER_AUTH_URL`).

### 3. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Build for production

```bash
npm run build
npm run start
```

## Environment Variable Names

- `BETTER_AUTH_URL`
- `BETTER_AUTH_SECRET`
- `DATABASE_URL`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `NEXT_PUBLIC_API_URL`
- `API_URL`
- `NEXT_PUBLIC_IMGBB_API_KEY`

## Notes

- Browser API requests use the same-origin proxy route: `src/app/api/home/[...path]/route.ts`.
- Do not commit `.env.local` or real secrets. Use `.env.example` as a template.
