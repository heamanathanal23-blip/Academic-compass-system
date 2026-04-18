# 🚀 DEPLOY FRONTEND TO VERCEL + BACKEND TO RENDER

## ⏱️ Time: 10 minutes total (Just click and wait!)

---

## 📱 PART 1: DEPLOY FRONTEND TO VERCEL (5 minutes)

### Step 1: Open Vercel
- Go to: https://vercel.com
- Click **"Sign Up"**
- Choose **"Continue with GitHub"**
- Authorize GitHub account

### Step 2: Create New Project
- Click **"New Project"** (or "+ Add New")
- Click **"Import Project"**
- Select **"academic-compliance-system"** from the list
- Click **"Import"**

### Step 3: Configure Project
- **Framework Preset**: Select **"Vite"**
- **Build Command**: `npm run build` (should be auto-filled)
- **Output Directory**: `dist` (should be auto-filled)
- Leave everything else default
- Click **"Deploy"**

### Step 4: Wait for Deployment
- You'll see a progress bar
- Wait 2-3 minutes
- When done, you'll see: **"Congratulations! Your deployment is ready"**

### Step 5: Get Your Frontend URL ✅
After deployment succeeds, you'll see a URL like:
```
https://academic-compliance-system-xyz123.vercel.app
```

**SAVE THIS URL!** You'll need it for backend configuration.

---

## 🔧 PART 2: DEPLOY BACKEND TO RENDER (5 minutes)

### Step 1: Open Render
- Go to: https://render.com
- Click **"Sign Up"**
- Choose **"GitHub"**
- Authorize GitHub account

### Step 2: Create Web Service
- Click **"New +"** (top right)
- Click **"Web Service"**
- Select **"Build and deploy from a Git repository"**
- Click **"Next"**

### Step 3: Connect Repository
- Click **"Connect Account"** (if needed)
- In the list, find and click **"academic-compliance-system"**
- Click **"Connect"**

### Step 4: Configure Service
Fill in these fields:

| Field | Value |
|-------|-------|
| **Name** | `academic-compass-backend` |
| **Runtime** | `Node` |
| **Build Command** | `cd backend && npm install` |
| **Start Command** | `cd backend && npm start` |

### Step 5: Add Environment Variables
Click **"Advanced"** → **"Add Environment Variable"**

Add these **ONE BY ONE**:

**1. First variable:**
- Key: `MONGO_URI`
- Value: `mongodb+srv://heamanathanadmin:heamanathanadmin@cluster0.0mkiivp.mongodb.net/academic_compass`
- Click **"Add"**

**2. Second variable:**
- Key: `JWT_SECRET`
- Value: `your_jwt_secret_key_change_this_in_production`
- Click **"Add"**

**3. Third variable:**
- Key: `NODE_ENV`
- Value: `production`
- Click **"Add"**

**4. Fourth variable:**
- Key: `PORT`
- Value: `10000`
- Click **"Add"**

**5. Fifth variable:**
- Key: `CORS_ORIGIN`
- Value: **PASTE YOUR VERCEL URL FROM PART 1**
  - Example: `https://academic-compliance-system-xyz123.vercel.app`
- Click **"Add"**

### Step 6: Deploy
- Click **"Create Web Service"** (blue button at bottom)
- Wait 3-5 minutes for build and deployment

### Step 7: Wait for "Live" Status
- You'll see logs scrolling
- When you see **"Live"** in green, deployment is complete!

### Step 8: Get Your Backend URL ✅
- Look at the URL at top of the page
- It will be something like: `https://academic-compass-backend.onrender.com`

**SAVE THIS URL!**

---

## ✅ YOUR FINAL DEPLOYMENT URLs

```
📱 FRONTEND (Vercel):
   https://academic-compliance-system-xyz123.vercel.app

🔧 BACKEND (Render):
   https://academic-compass-backend.onrender.com

💾 DATABASE (MongoDB Atlas):
   Already connected!
```

---

## 🔐 TEST YOUR APP

### 1. Open Frontend URL
- Go to: `https://your-frontend-url.vercel.app`
- You should see the login page

### 2. Login with these credentials:
```
Email: admin@university.edu
Password: password123
```

### 3. Check if it works
- If dashboard loads with data → ✅ Success!
- If you see errors → Check error console (see troubleshooting below)

### 4. Test Backend (Optional)
```
Go to: https://your-backend-url.onrender.com/health

You should see:
{ "status": "Server is running" }
```

---

## 🆘 TROUBLESHOOTING

### Problem: Frontend shows blank page or error

**Solution:**
1. Open browser console (F12)
2. Check if there's a network error
3. Verify backend URL is correct in Render CORS_ORIGIN

### Problem: "Cannot connect to API" message

**Solution:**
1. Go to Render dashboard
2. Find your backend service
3. Go to **Environment**
4. Update `CORS_ORIGIN` with your EXACT Vercel URL
5. Click **"Save"** (service will redeploy)
6. Refresh frontend in browser

### Problem: Backend build fails on Render

**Solution:**
1. Check the build logs in Render
2. Usually it's a missing environment variable
3. Verify all 5 environment variables are added
4. Click **"Manual Deploy"** to retry

### Problem: Login doesn't work

**Solution:**
1. Check if MongoDB MONGO_URI is correct
2. Verify CORS_ORIGIN includes your frontend URL
3. Check backend logs in Render dashboard

---

## 📊 WHAT YOUR DEPLOYMENT LOOKS LIKE

```
┌─────────────────────────────────────┐
│  User's Browser                      │
│  https://your-frontend.vercel.app   │
└──────────────┬──────────────────────┘
               │
               │ (API calls)
               ▼
┌─────────────────────────────────────┐
│  Vercel CDN (Frontend)               │
│  • Global servers                    │
│  • Super fast                        │
│  • Auto-updates on code push         │
└──────────────┬──────────────────────┘
               │
               │ /api/* requests
               ▼
┌─────────────────────────────────────┐
│  Render (Backend Server)             │
│  https://your-backend.onrender.com  │
│  • Node.js running                   │
│  • Handles all API requests          │
│  • Connects to database              │
└──────────────┬──────────────────────┘
               │
               │ (queries)
               ▼
┌─────────────────────────────────────┐
│  MongoDB Atlas (Database)            │
│  • Cloud database                    │
│  • Stores all data                   │
│  • Always available                  │
└─────────────────────────────────────┘
```

---

## 🎉 YOU'RE DONE!

Your app is now:
- ✅ Deployed to Vercel (frontend)
- ✅ Deployed to Render (backend)
- ✅ Connected to MongoDB Atlas (database)
- ✅ Live on the internet!
- ✅ Accessible worldwide!

Share your frontend URL with anyone and they can use your app!

---

## 📝 KEEP THIS INFO SAFE

Save these URLs somewhere:
```
Frontend: _________________________________
Backend: __________________________________
GitHub: https://github.com/heamanathanal23-blip/academic-compliance-system
```

You'll need them for updates and troubleshooting!

---

**Done! Your deployment is complete! 🚀**
