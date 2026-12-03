# SmartHire AI - Vercel Deployment Guide

## 🚀 Consolidated Monorepo Deployment to Vercel

This project is configured for **single Vercel project deployment** with both frontend and backend running together.

### Project Structure
```
smarthire-ai/
├── frontend/          # React + Vite app
├── backend/           # Express.js API
├── api/               # Vercel Serverless Functions
├── vercel.json        # Deployment configuration
└── package.json       # Monorepo root
```

---

## 📋 Pre-Deployment Checklist

- ✅ GitHub repository connected (aditya262006/SmartHireAI)
- ✅ Neon PostgreSQL database configured
- ✅ Environment variables prepared
- ✅ Backend Express app ready
- ✅ Frontend Vite build ready

---

## 🔑 Required Environment Variables

Set these in Vercel Project Settings → Environment Variables:

### Database
```
DATABASE_URL=postgresql://neondb_owner:npg_eqiYJXDhCb49@ep-nameless-cloud-avpvpy52-pooler.c-11.us-east-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require
POSTGRES_URL_NON_POOLING=postgresql://neondb_owner:npg_eqiYJXDhCb49@ep-nameless-cloud-avpvpy52.c-11.us-east-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require
```

### Authentication & API Keys
```
JWT_SECRET=your_jwt_secret_key_here
OPENAI_API_KEY=your_openai_api_key
SENDGRID_API_KEY=your_sendgrid_api_key
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

### Frontend Configuration
```
VITE_API_BASE_URL=https://your-vercel-deployment.vercel.app/api
FRONTEND_URL=https://your-vercel-deployment.vercel.app
```

---

## 📝 Step-by-Step Deployment

### Step 1: Push Code to GitHub
```bash
git add .
git commit -m "Configure for Vercel deployment"
git push origin v0/deployment-configuration-efd49c2b
```

### Step 2: Import Project to Vercel

1. Go to **[vercel.com/dashboard](https://vercel.com/dashboard)**
2. Click **"Add New"** → **"Project"**
3. Select **Import Git Repository**
4. Choose `aditya262006/SmartHireAI`
5. Click **Import**

### Step 3: Configure Build Settings

In the Import dialog:

- **Framework Preset:** Other (Node.js)
- **Root Directory:** `.` (root)
- **Build Command:** `npm run build`
- **Output Directory:** `frontend/dist`
- **Install Command:** `npm install --workspaces`

### Step 4: Add Environment Variables

1. Go to **Settings** → **Environment Variables**
2. Add all variables from the "Required Environment Variables" section above
3. For each variable, set availability to: **Production**, **Preview**, **Development**

### Step 5: Deploy

1. Click **Deploy**
2. Wait for build to complete (~2-3 minutes)
3. Your app will be live at `https://your-project.vercel.app`

---

## 🔗 API Routing

After deployment:
- **Frontend:** `https://your-project.vercel.app/`
- **API Endpoints:** `https://your-project.vercel.app/api/*`
- **Health Check:** `https://your-project.vercel.app/api/health`

---

## 🐛 Troubleshooting

### Build Fails
- Check that all dependencies are installed: `npm install --workspaces`
- Verify Node.js version requirement (18+)
- Check build logs in Vercel dashboard

### Environment Variables Not Loaded
- Ensure variables are set in Vercel dashboard
- Redeploy project to apply changes
- Check `.env.development.local` is in `.gitignore`

### Database Connection Fails
- Verify `DATABASE_URL` is correct
- Check Neon connection pooling is enabled
- Confirm IP whitelist allows Vercel IPs (usually auto-configured)

### Frontend Not Loading
- Check that `VITE_API_BASE_URL` points to correct deployment URL
- Clear browser cache (`Cmd+Shift+R`)
- Check browser console for CORS errors

---

## 📊 Monitoring & Logs

In Vercel Dashboard:
1. Go to **Deployments** tab
2. Click on latest deployment
3. View **Logs** for errors and debug info
4. Monitor **Analytics** for performance metrics

---

## 🔄 Continuous Deployment

Every push to your repository will:
1. Trigger automatic build
2. Run tests (if configured)
3. Deploy to preview URL (for PRs)
4. Deploy to production (when merged to main branch)

---

## 📞 Support

- **Vercel Docs:** https://vercel.com/docs
- **Next.js Guide:** https://nextjs.org/docs/deployment/vercel
- **Neon Docs:** https://neon.tech/docs
