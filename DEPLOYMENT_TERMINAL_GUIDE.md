# 🚀 COMPLETE DEPLOYMENT GUIDE - Terminal Commands

## ✅ What's Ready
- ✅ Frontend built successfully (`dist/` folder ready)
- ✅ Backend `.env` configured  
- ✅ Firebase config files created

---

## 📋 PART 1: DEPLOY FRONTEND TO FIREBASE HOSTING (3 minutes)

### Install Firebase CLI
```bash
npm install -g firebase-tools
```

### Login to Firebase
```bash
firebase login
```
- Opens browser → Sign in with Google account
- Allow permissions → Confirm in terminal

### Deploy Frontend
```bash
firebase deploy --only hosting
```

**Expected output:**
```
✔  Deploy complete!

Project Console: https://console.firebase.google.com/project/academiccompasssystem
Hosting URL: https://academiccompasssystem.web.app
```

**✅ SAVE YOUR FRONTEND URL!** Example:
```
https://academiccompasssystem.web.app
```

---

## 🔧 PART 2: DEPLOY BACKEND TO RENDER (5 minutes)

### Prerequisites
1. **GitHub Account** - with your code pushed
2. **Git Commands** (if needed):
   ```bash
   git add .
   git commit -m "Ready for deployment"
   git push
   ```

### Step 1: Go to Render.com
- URL: https://render.com
- Sign up with GitHub
- Authorize access to your repository

### Step 2: Create Web Service
1. Click **"New +"** → **"Web Service"**
2. Select **"Build and deploy from a Git repository"** → **"Next"**
3. Find and click your repo: **`academic-compliance-system`** → **"Connect"**

### Step 3: Configure Service
Fill in these exact values:

| Field | Value |
|-------|-------|
| Name | `academic-compass-backend` |
| Root Directory | `backend` |
| Runtime | `Node` |
| Build Command | `npm install` |
| Start Command | `npm start` |

### Step 4: Set Environment Variables
Click **"Advanced"** → Add these ONE BY ONE:

```
MONGO_URI = mongodb+srv://heamanathanadmin:heamanathanadmin@cluster0.0mkiivp.mongodb.net/academic_compass
JWT_SECRET = your_secure_jwt_secret_key_change_in_production_2024
NODE_ENV = production
PORT = 10000
CORS_ORIGIN = https://academiccompasssystem.web.app,https://yourdomain.com
USE_MOCK_DATA = false
ALLOW_MEMORY_FALLBACK = false
```

### Step 5: Deploy
Click **"Create Web Service"** 

**Wait 2-3 minutes** → You'll see:
```
✓ Your service is live!
Your Render URL: https://academic-compass-backend-xxxx.onrender.com
```

**✅ SAVE YOUR BACKEND URL!** Example:
```
https://academic-compass-backend-xxxx.onrender.com
```

---

## 🔗 PART 3: UPDATE FRONTEND TO USE DEPLOYED BACKEND

### Update API Base URL
Edit: `src/lib/utils.ts` or create `.env.production`:

**Option A: Using Environment Variable**
```bash
# Create .env.production in root directory
VITE_API_BASE_URL=https://academic-compass-backend-xxxx.onrender.com
```

**Option B: Update in Code**
In `src/services/` or API client file:
```typescript
const API_BASE_URL = process.env.VITE_API_BASE_URL || 'https://academic-compass-backend-xxxx.onrender.com';
```

### Rebuild and Redeploy Frontend
```bash
npm run build
firebase deploy --only hosting
```

---

## ✨ PART 4: TEST YOUR DEPLOYMENT

### Test Backend Health
```bash
curl https://academic-compass-backend-xxxx.onrender.com/health
```

Expected response:
```json
{"status":"Server is running","databaseState":"connected"}
```

### Test Frontend
Open in browser:
```
https://academiccompasssystem.web.app
```

**You should see:**
✅ Login page loads without errors  
✅ No CORS errors in console  
✅ Can sign in with credentials:
- Email: `student@university.edu`
- Password: `password123`

---

## 🆘 TROUBLESHOOTING

### "Firebase deploy failed"
```bash
firebase logout
firebase login
firebase deploy --only hosting
```

### "Backend connection errors"
1. Check CORS_ORIGIN in Render environment variables
2. Ensure MongoDB connection is working
3. Restart the Render service

### "Still seeing old version"
```bash
# Clear cache
npm run build
firebase deploy --only hosting --force
```

---

## 📊 YOUR DEPLOYMENT URLS

Copy these after deployment completes:

**Frontend:**
```
https://academiccompasssystem.web.app
```

**Backend:**
```
https://academic-compass-backend-xxxx.onrender.com
```

**Admin Console:**
```
https://console.firebase.google.com/project/academiccompasssystem
```

---

## 🎯 DEPLOYMENT CHECKLIST

- [ ] Firebase CLI installed & logged in
- [ ] Frontend built (`dist/` folder)
- [ ] Frontend deployed to Firebase Hosting
- [ ] Backend deployed to Render
- [ ] Environment variables set in Render
- [ ] CORS_ORIGIN includes frontend URL
- [ ] Backend health check passes
- [ ] Frontend loads without errors
- [ ] Can log in successfully

