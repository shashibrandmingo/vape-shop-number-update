# Site Number Manager (React + Node.js + MongoDB)

Ek central dashboard jahan se aap apni saari frontend websites ke **Mobile** aur **WhatsApp** numbers ek jagah se manage aur update kar sakte hain — bina baar-baar code open kiye.

## Folder Structure

```
vape shop number/
├── backend/              <-- Node.js + Express + MongoDB
│   ├── .env              <-- MongoDB URL, Password, Port
│   ├── .env.example
│   ├── index.js
│   ├── store.js
│   ├── auth.js
│   └── package.json
└── frontend/             <-- React + Vite Dashboard
    ├── src/
    ├── dist/             <-- Production build (backend serve karta hai)
    └── package.json
```

## Local Setup & Run

1. `backend/.env` file me apna `MONGODB_URI`, `ADMIN_PASSWORD`, aur `AUTH_SECRET` set karein.
   *(Agar `MONGODB_URI` blank hai to data local `data/sites.json` me save hoga.)*
2. Packages install aur React build karein:
   ```bash
   npm run build
   ```
3. Server start karein:
   ```bash
   npm start
   ```
   Dashboard `http://localhost:3000` par khulega.

## Hostinger (Backend) + Vercel (Frontend) Deploy Guide

### Step 1: Backend Hostinger par Deploy karein
1. Sirf `backend/` folder (bina `node_modules` ke) Hostinger Node.js Web App / VPS par upload karein.
   > **Note:** Agar aapke Hostinger plan me Node.js Web App option nahi hai (sirf PHP/HTML shared hosting hai), to Node.js backend chalane ke liye Hostinger ka **Node.js Web App** (Business/Cloud) ya **VPS** plan chahiye hota hai.
2. Hostinger Environment Variables (ya `backend/.env`) me set karein:
   - `MONGODB_URI` = apna MongoDB Atlas connection string
   - `ADMIN_PASSWORD` = apna strong password
   - `AUTH_SECRET` = koi bhi lamba random text
   - `FRONTEND_URL` = apna Vercel URL (e.g. `https://your-dashboard.vercel.app`) — blank chhodne par sab origins allowed rahenge.
3. **Install command:** `npm install`
4. **Entry file / Start command:** `index.js` (`npm start`)
5. Deploy hone ke baad `https://your-backend-domain.com/api/health` kholkar check karein (`{"ok":true,"storage":"mongodb"}`).

### Step 2: Frontend Vercel par Deploy karein
1. Vercel par **New Project** banayein aur **Root Directory** me `frontend` select karein.
2. **Environment Variables** me add karein:
   - `VITE_API_URL` = `https://your-backend-domain.com` *(bina trailing `/` ke)*
3. **Build Command:** `npm run build` | **Output Directory:** `dist`
4. Deploy dabayein — `frontend/vercel.json` automatically SPA routing handle kar lega, aur **Get Script** modal me bhi aapke Hostinger backend ka live URL dikhega!

## Frontend Websites par Number kaise Connect karein

1. Dashboard me **Add Website** par click karke apni site add karein.
2. **Get Script** button par click karke `<script>` tag copy karein aur apni frontend website ke `</body>` se pehle paste karein:
   ```html
   <script src="https://your-dashboard-domain.com/embed.js" data-site="your-site-id" defer></script>
   ```
3. Jahan number dikhana ho wahan `data-phone` ya `data-phone-link` / `data-whatsapp-link` lagayein:
   ```html
   <span data-phone>Loading...</span>
   <a href="tel:" data-phone-link data-phone-text>Call Now</a>
   <a href="#" data-whatsapp-link target="_blank">WhatsApp</a>
   ```
4. Iske baad jab bhi aap Dashboard me number change karke **Save Number** dabayenge, live website par number turant update ho jayega!
