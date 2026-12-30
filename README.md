# Shopora Frontend

The web app for Shopora, a multi-vendor marketplace where the platform and independent sellers sell in one store.

**Live:** [shopora-flame.vercel.app](https://shopora-flame.vercel.app) · **API:** [shopora-server](https://github.com/mohinranait/shopora-server)

![Shopora product listing with category, price and brand filters](docs/products.jpg)

## Features

**Customers**

- Product search, filters and variants
- Seller stores, wishlist and cart
- Guest checkout with cash on delivery, and order tracking
- Account dashboard and order history

**Sellers**

- Registration, then approval by an admin
- Product and order management
- Wallet with available balance, held earnings and payout requests
- Store settings and notifications

**Admins**

- Sales dashboard
- Product, category, brand, attribute and slider management
- Seller applications, customers, orders and payouts
- Site, payment and tracking settings

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Interface | Tailwind CSS 4, shadcn/ui, Recharts, Embla Carousel |
| State and data | Redux Toolkit, RTK Query |
| Forms | React Hook Form, Zod |
| Hosting | Vercel |

## Run it locally

You need Node.js 24 and a running [Shopora API](https://github.com/mohinranait/shopora-server).

```bash
git clone https://github.com/mohinranait/shopora-frontend.git
cd shopora-frontend
npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

Start the app:

```bash
npm run dev
```

Open [localhost:3000](http://localhost:3000).

| Area | Address |
|---|---|
| Store | `/` |
| Seller login | `/seller/login` |
| Admin login | `/admin-login` |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Builds for production |
| `npm start` | Runs the production build |
| `npm run lint` | Runs ESLint |

## Project structure

```text
src/
├── app/
│   ├── (root)/       Store, cart, checkout and customer pages
│   ├── (seller)/     Seller dashboard
│   ├── (admin)/      Admin panel
│   └── (landing)/    Campaign pages
├── components/       Interface components, grouped by feature
├── context/          Login, cart and theme state
├── lib/              Cart, product, session and tracking helpers
├── redux/            Store and RTK Query API
├── types/            Shared TypeScript types
└── middleware.ts     Redirects visitors who are not logged in
```

The middleware only handles redirects. The API checks the token and role on every protected request.

## Author

**Md. Ebrahim** · [Portfolio](https://ebrahim-delta.vercel.app) · [GitHub](https://github.com/mohinranait) · [LinkedIn](https://www.linkedin.com/in/mohinrana/)
