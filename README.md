# Cute MC Store

A full-stack Minecraft Server Online Store built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Prisma (PostgreSQL)**, and **Nodemailer**.

## Project Structure

```
prisma/              Database schema and seed entry point
public/defaults/     Default logo, banner and item artwork (SVG)
src/app/             Pages (/, /checkout, /cpanel) and API routes (src/app/api)
src/components/
  store/             Storefront, navbar, cart, item and login modals
  checkout/          Checkout and payment screen
  cpanel/            Admin dashboard, login and image upload field
  shared/            Player avatar and section icons used in several places
  providers/         Cart and player session context
src/lib/             Database client, auth, mailer, seed data, validation
```

## Features

- **Pink & White Storefront (`/`)**: Announcement bar, hero banner with Server Logo & Name, one-click Copy Server IP (Java & Bedrock port toggle), Discord invite button, featured packages, responsive category sidebar & mobile pill bar, item detail modal, and slide-over shopping cart.
- **Minecraft Username Login**: Passwordless player authentication with Java / Bedrock edition toggle, live skin head avatars (`mc-heads.net`), and cookie + `localStorage` persistence.
- **Custom QR Checkout (`/checkout`, `/payment` redirects here)**: Structured checkout interface with live 15-minute session timer, generative frosted-glass blurred QR container ("Click to Reveal QR Code"), Transaction ID / UTR input, optional payment screenshot upload, and mandatory online/delivery notices.
- **Multi-Gmail Order Notifications**: Sends rich HTML order alert emails via Nodemailer to all active Gmail recipients configured in the CPanel.
- **Full-Access Admin CPanel (`/cpanel`)**: Password-protected (`hackerkimkb` by default) dashboard to manage site branding, theme accent color, word-by-word texts, custom homepage sections, store sections, store items, QR code & checkout instructions, notification emails, and order statuses.

---

## Local Setup Instructions

### 1. Prerequisites
- **Node.js 18+** (LTS recommended) and **npm**

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
*(On Windows PowerShell: `Copy-Item .env.example .env`)*

Edit `.env` with your values:
```env
DATABASE_URL="file:./dev.db"

ADMIN_PASSWORD="hackerkimkb"
SESSION_SECRET="your-long-random-secret-string"

SMTP_HOST="smtp.gmail.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="your-store-email@gmail.com"
SMTP_PASS="your-16-char-gmail-app-password"
SMTP_FROM_NAME="Cute MC Store"
```

> **Gmail SMTP Tip:** Use a **Google App Password** (Google Account → Security → 2-Step Verification → App passwords) for `SMTP_PASS`, not your regular Gmail password.

### 4. Initialize the Database
Generate the Prisma client and push the schema to SQLite:
```bash
npx prisma generate
npx prisma db push
```
*(Optional)* Manually trigger the seed script (the app also auto-seeds default categories, sample items, and site settings on first page load):
```bash
npm run db:seed
```

### 5. Run the Development Server
```bash
npm run dev
```
Open:
- **Storefront:** http://localhost:3000
- **Checkout:** http://localhost:3000/checkout
- **Admin CPanel:** http://localhost:3000/cpanel (default password: `hackerkimkb`)

### Production Build
```bash
npm run build
npm run start
```

### Order Emails
Every new order is emailed to the active addresses in **CPanel → Emails**, plus `ORDER_NOTIFY_EMAIL` if set. Sending uses Gmail SMTP:
1. Turn on 2-Step Verification for the Gmail account that will send the emails.
2. Create an App Password at https://myaccount.google.com/apppasswords.
3. Set `SMTP_USER` to that Gmail address and `SMTP_PASS` to the 16-character App Password (in `.env` locally, and in Vercel under Settings → Environment Variables), then redeploy.
4. Use **Send Test** in CPanel → Emails to confirm. If an order email fails, the reason is shown on the order in CPanel.

### Image Storage
All uploads (logo, banner, item images, icons, QR code, payment screenshots) go through `src/lib/image-storage.ts`. Supported formats are PNG, JPG, WEBP, GIF, AVIF, SVG and ICO, up to 4 MB each. Files are saved in the `StoredImage` database table and served from `/api/uploads/<file>`. If a Vercel Blob store is connected, they go to Blob instead.

### Database
The app uses PostgreSQL. SQLite does not work on Vercel because the filesystem is read-only and resets between requests. Set `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct) in `.env`. A free Neon database works for both local and production.

---

## Deploying to Vercel

1. Push this folder to a GitHub repository, then import it at https://vercel.com/new. Vercel detects Next.js and uses `vercel.json`.
2. In the project, open **Storage** and add:
   - **Neon (Postgres)**. This sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
   - **Blob** (optional). Without it, uploaded images are stored in the database, which works with no setup. With it, Vercel sets `BLOB_READ_WRITE_TOKEN` and uploads go to Blob.
3. In **Settings → Environment Variables**, add `ADMIN_PASSWORD`, `SESSION_SECRET` (32+ random characters, required), and the `SMTP_*` values from `.env.example`.
4. Redeploy. Each build runs `prisma db push`, which creates or updates the tables. It stops the build instead of deleting data if a schema change would lose data. The store seeds default content on the first page load.
