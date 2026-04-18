# 🚀 QUICK DEPLOYMENT - Copy & Paste Commands

## STEP 1: Deploy to Firebase Hosting (2 minutes)

Run this command:
```bash
firebase deploy --only hosting
```

**You'll see:**
```
✔ Deploy complete!
Hosting URL: https://your-project.web.app
```

---

## STEP 2: Get Your Firebase Hosting URL

After deployment, your frontend is live at:
```
https://academic-compass-system.web.app
```

---

## STEP 3: Deploy Backend to Render

Since Render requires the code to be pushed to GitHub:

### If using Git:
```bash
git add .
git commit -m "Ready for production deployment"
git push
```

### Then go to: https://render.com

1. Sign up with GitHub
2. Click "New +" → "Web Service"  
3. Select your repository
4. Fill in these details:

| Setting | Value |
|---------|-------|
| Name | `academic-compass-backend` |
| Root Directory | `backend` |
| Runtime | `Node` |
| Build Command | `npm install` |
| Start Command | `npm start` |

5. Click "Advanced" → Add Environment Variables:

```
MONGO_URI = mongodb+srv://heamanathanadmin:heamanathanadmin@cluster0.0mkiivp.mongodb.net/academic_compass
JWT_SECRET = change_this_to_random_secret_key_production
NODE_ENV = production
CORS_ORIGIN = https://academic-compass-system.web.app
USE_MOCK_DATA = false
```

6. Click "Create Web Service" → Wait 2-3 minutes

**Your backend URL will be:**
```
https://academic-compass-backend-xxxx.onrender.com
```

---

## STEP 4: Update Frontend API URL

Edit file: `src/lib/firebase.ts` OR create `.env.production`

Add this variable with your Render backend URL:
```
VITE_API_BASE_URL=https://academic-compass-backend-xxxx.onrender.com
```

---

## STEP 5: Rebuild & Redeploy

```bash
npm run build
firebase deploy --only hosting
```

---

## ✅ FINAL URLS

**Frontend (Firebase):**
```
https://academic-compass-system.web.app
```

**Backend (Render):**
```
https://academic-compass-backend-xxxx.onrender.com
```

**Test the backend:**
```bash
curl https://academic-compass-backend-xxxx.onrender.com/health
```

---

## 🎯 LOGIN CREDENTIALS

```
Email: student@university.edu
Password: password123
```

Done! ✨
