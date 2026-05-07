# MediQuick Local Setup Guide (Windows + XAMPP)

Follow these steps to get your online pharmacy application running on your local machine.

## 1. Prerequisites
* **Node.js**: Download and install from [nodejs.org](https://nextjs.org/).
* **XAMPP**: Download and install from [apachefriends.org](https://www.apachefriends.org/).

## 2. Database Setup (XAMPP)
1. Open the **XAMPP Control Panel**.
2. Start the **Apache** and **MySQL** modules.
3. Click the **Admin** button next to MySQL to open **phpMyAdmin**.
4. Create a new database named `mediquick`.
   * Click "New" in the left sidebar.
   * Database name: `mediquick`.
   * Click "Create".

## 3. Environment Configuration
Update the `.env` file in the root directory:

```env
DATABASE_URL=mysql://root@localhost:3306/mediquick
GOOGLE_GENAI_API_KEY=your_actual_key_here
```

## 4. Initialization
Open your terminal in the project folder and run:

```bash
# Install dependencies
npm install

# Push the schema to your local database
npx prisma db push

# Seed the test data
npx prisma db seed
```

## 5. Run the App
```bash
npm run dev
```
Open [http://localhost:9002](http://localhost:9002) in your browser.

## Troubleshooting P1012 Error
If you see "the URL must start with the protocol `mysql://`", ensure:
1. Your `.env` file is in the root folder (next to `package.json`).
2. There are no spaces around the `=` sign in the `.env` file.
3. You have restarted your terminal after creating the `.env` file.
