# Deploying VIORA Retail Edge to Vercel

This guide explains how to deploy this application to **Vercel** with full client-side routing support and Gemini API Integration.

## Prerequisites

1. Have a [Vercel account](https://vercel.com).
2. Install the [Vercel CLI](https://vercel.com/cli) (optional, if you'd like to deploy from the command line).

---

## Deployment Steps

### Method 1: Deploy with Vercel CLI (Fastest)

1. Open your terminal in this project's root folder.
2. Log in to Vercel (if you haven't already):
   ```bash
   vercel login
   ```
3. Run the deploy command:
   ```bash
   vercel
   ```
4. Follow the prompts:
   - **Set up and deploy?** Yes
   - **Which scope?** (Your Vercel Scope/Account)
   - **Link to existing project?** No
   - **What's your project's name?** `viora-retail-edge` (or any name you prefer)
   - **In which directory is your code located?** `./` (Press Enter)
   - **Want to modify build settings?** No (Vercel automatically detects the Vite configuration).
5. Open the Project Settings in Vercel Dashboard to insert environment variables (see below).
6. Deploy to production:
   ```bash
   vercel --prod
   ```

---

### Method 2: Deploy from GitHub/GitLab/Bitbucket

1. Push this project code to your online Git repository (GitHub/GitLab/Bitbucket).
2. Go to [Vercel Dashboard](https://vercel.com/dashboard) and click **"Add New..."** -> **"Project"**.
3. Import your repository.
4. Under **"Environment Variables"**, add:
   - **Key:** `GEMINI_API_KEY`
   - **Value:** *Your Gemini API Key* (optional but required for AI Insights).
5. Click **"Deploy"**.

---

## Features Configured

- **Single Page Application (SPA) Routing:** We added a custom `vercel.json` in the root that automatically redirects deep router links back to `index.html` to prevent any 404 errors when refreshing different views.
- **Vite Build Configuration:** Vercel automatically runs `npm run build` and serves static assets from the `dist` directory.
- **PWA Capabilities:** The application has PWA caching configured, meaning it will load super fast and function offline while using the local browser storage on Vercel.
