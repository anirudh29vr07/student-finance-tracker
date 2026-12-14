# Student Finance Tracker

A browser-only tool for importing a CSV of transactions, cleaning and categorizing rows, reviewing spending charts, setting category budgets, and spotting recurring payments. The built-in demonstration data is fake.

## Privacy

CSV files are parsed locally in your browser and are never uploaded. The app has no account, analytics, tracking, or remote logging. Budget limits and category corrections are saved only in this browser's localStorage. The app and its libraries are stored in this repository, so the core features work with the internet disconnected. PapaParse is used only for local files; its remote URL parsing path is disabled.

## Run the app

Open `index.html` in a browser. Choose a CSV from your device or click **Try with sample data** to use the fake example transactions.

## Run tests

From the project folder, run:

```sh
node --test
```

## Project structure

```text
index.html                  App page and dashboard markup
style.css                   Responsive visual styles
app.js                      Browser interactions, CSV import, rendering, and local preferences
cleaning.js                 CSV row cleanup and normalization
categories.js               Keyword categories and merchant corrections
stats.js                    Dashboard calculations
subscriptions.js            Recurring payment detection
vendor/chart.umd.min.js     Local Chart.js library
vendor/papaparse.min.js      Local PapaParse library (remote URL mode disabled)
tests/                      Node built-in test suite
sample-transactions.csv      Example CSV file
initial test.csv             Example CSV file
AGENTS.md                    Project rules
```

## Screenshots

Add screenshots of the app using only fake sample data to the `screenshots/` folder.

![Dashboard screenshot placeholder](screenshots/dashboard.png)

![Budgets screenshot placeholder](screenshots/budgets.png)

![Subscriptions screenshot placeholder](screenshots/subscriptions.png)
