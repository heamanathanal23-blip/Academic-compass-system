# 📱 CREATE FIREBASE PROJECT - Step by Step

## STEP 1: Go to Firebase Console
```
https://console.firebase.google.com
```

## STEP 2: Create New Project
1. Click **"Add project"** or **"Create a project"**
2. Enter Project Name:
   ```
   academic-compass-system
   ```
3. Click **"Continue"**

## STEP 3: Enable Google Analytics (Optional)
- You can disable it for now
- Click **"Create project"**
- Wait 2-3 minutes...

## STEP 4: You'll See Success Screen
You should see:
```
✓ Your Firebase project is ready!
```

## STEP 5: Copy Your Project ID
The project ID should be: `academic-compass-system`

## STEP 6: Go Back to Terminal & Deploy

Once the project is created, run:
```bash
cd e:\akash\academic-compliance-system-main\academic-compliance-system-main
firebase deploy --only hosting
```

---

## ✨ After Successful Deployment

You'll get your live URL:
```
https://academic-compass-system.web.app
```

---

**Next:** Create the backend project on Render (see QUICK_DEPLOY.md)
