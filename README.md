# DietDiary

A meal and nutrition tracker: plan breakfast, lunch and dinner for each day, see weekly calories and
protein on a chart, check your BMI and ask a nutrition chatbot. Administrators manage the food
catalogue and user accounts from a separate dashboard.

**Live demo:** https://dietdiary-five.vercel.app. Click **Continue as guest** to explore without
signing up, or **Open demo admin** to see the admin screens.

![DietDiary dashboard](docs/screenshot.jpg)

## Features

- **Meal planner:** pick foods for each meal and day; calories and protein are calculated from the catalogue.
- **Weekly dashboard:** calories and protein for the week on one chart.
- **BMI assessment:** BMI calculation with a visual gauge.
- **Nutrition chatbots:** users get instant answers from the food catalogue (e.g. highest-protein foods); the admin assistant uses Google Gemini for nutrition facts.
- **Food catalogue:** browse foods with images and nutrition facts; admins can add new ones.
- **Admin dashboard:** user list with last login, user removal and catalogue management.
- **Guest access:** a private account seeded with a sample week of meals, deleted after 24 hours.
- **Demo admin:** every admin screen without a password; it can delete guest accounts only.

## Tech stack

- **Backend:** Node.js, Express, MySQL (`mysql2`), TLS-ready for hosted MySQL such as TiDB Cloud
- **Frontend:** HTML, CSS, JavaScript, Bootstrap, Chart.js
- **AI:** Google Gemini (`gemini-flash-lite-latest` by default)
- **Hosting:** Vercel (the Express app runs as a serverless function; tables are created automatically)

## Run it locally

Requires Node.js 18+ and a MySQL-compatible database.

```bash
git clone https://github.com/parag8487/Diet-diary.git
cd Diet-diary
npm install
npm start              # http://localhost:3000
```

Create a `.env` file first:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
DB_NAME=dietdiary
# true for hosted MySQL that requires TLS (e.g. TiDB Cloud on port 4000)
DB_SSL=false

# Gemini key for the admin nutrition assistant (GOOGLE_API_KEY also works)
GEMINI_API_KEY=

# Real admin sign-in; leave ADMIN_PASSWORD unset to allow only the demo admin
ADMIN_USERNAME=admin
ADMIN_PASSWORD=
# Optional: secret for signing admin sessions (defaults to one derived from DB_PASSWORD)
ADMIN_TOKEN_SECRET=
```

The tables (`customers`, `meals`, `food_items`) are created on first start.

## Access and security

- Guest accounts get a random password nobody knows and are reachable only through the guest button.
- Admin endpoints (`/get-customers`, `/delete-customer`) require a signed, expiring token issued by
  `/admin-login` (real admin) or `/admin-demo` (demo admin). The demo role cannot delete real users.
- The Gemini key is sent in a request header, never in the URL.

## Project structure

```
server.js        Express app: meals, foods, sign-up/login, admin and chatbot endpoints
access.js        Guest accounts, admin tokens and the demo-admin role
data/foods.json  Food catalogue
public/          Pages, scripts, styles and food images
```

## License

MIT, see [LICENSE](LICENSE). Created and maintained by **Parag Mohare**.
