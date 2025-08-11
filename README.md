# Smart Delivery Scheduler – Setup & Development Manual

Welcome! This guide will help you get the Smart Delivery Scheduler running locally for development or testing. Follow these steps to get started quickly.

## 1. Prerequisites

- Node.js (v18+ recommended)
- npm or yarn
- MySQL database (local or remote)

## 2. Clone the Repository

```
git clone <your-repo-url>
cd smart-delivery-scheduler
```

## 3. Environment Variables

Copy the example environment file and fill in your database credentials:

```
cp .env.example .env
```

Edit `.env` and set your MySQL connection string for `DATABASE_URL`.

## 4. Install Dependencies

```
npm install
# or
yarn install
```

## 5. Database Setup & Seeding

Run the Prisma migrations and seed the database. Seeding populates your database with initial demo data for development/testing:

```
npx prisma migrate dev --name init
```

You can also run the seeder script directly if you want to reseed at any time:

```
npx tsx prisma/seed.ts   # Directly runs the seed script
```

## 6. Running the App

Start the development server:

```
npm run dev
# or
yarn dev
```

The app will be available at http://localhost:3000

## 7. Development Tips

- All main logic is in the `app/` folder.
- API routes are in `app/routes/`.
- UI components are in `app/components/`.
- Seeder logic is in `prisma/seed.ts`.
- Update `.env` for any environment changes.

## 8. Common Commands

- Run migrations: `npx prisma migrate dev`
- Seed database: `npx prisma db seed`
- Start dev server: `npm run dev`
- Format code: `npm run format`

---

If you have any issues, check your environment variables and database connection first. Happy coding!

# Smart Delivery Scheduler

This project is a Shopify app built with Remix, Prisma, and MySQL for dynamic delivery scheduling.

## Quick Setup

1. **Install dependencies**

Using npm:

```sh
npm install
```

2. **Set up your database**

- Configure your database connection in `prisma/schema.prisma` and `.env` if needed.
- Run Prisma migrations:

```sh
npx prisma migrate dev
```

3. **Seed the database**

- Run the seed script to populate initial data:

```sh
npx tsx prisma/seed.ts
```

4. **Start the development server**

```sh
npm run dev
```

5. **Access the app**

- Follow the terminal instructions to open your app in the browser.

## Seeding the Database

The seed script (`prisma/seed.ts`) will populate your database with sample delivery zones, time slots, and other required data for testing and development.

To run the seed file:

```sh
npx tsx prisma/seed.ts
```

Make sure your database is migrated before running the seed script.

---

Enable scope =[read_delivery_customizations,write_delivery_customizations]

At Graphql playground need to find the FnId with this query---
query {
shopifyFunctions(first: 25) {
nodes {
app {
title
}
apiType
title
id
}
}
}

Create delivery-customization---

mutation{
deliveryCustomizationCreate(deliveryCustomization:{
functionId:"9ac8d895-7b89-4644-a6b5-467eda0d2393",
title:"Economy to Free Shipping rename",
enabled: true
}){
deliveryCustomization {
id
}
userErrors {
message
code
}
}
}
