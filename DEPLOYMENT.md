# NollyWin Deployment Guide

## Build Status
✅ **Production build passes successfully**

```
Route (app)                                Size     First Load JS
┌ ○ /                                     ...
├ ○ /_not-found                           ...
├ ○ /admin/*                              ...  (28 admin routes)
├ ƒ /api/airtime/subscribe                ...  (dynamic)
├ ƒ /api/client-token                     ...  (dynamic)
├ ○ /auth                                 ...
├ ○ /game                                 ...
├ ○ /home                                 ...
└ ○ /store                                ...

○  (Static)   36 routes prerendered as static content
ƒ  (Dynamic)  3 API routes server-rendered on demand
```

## Environment Variables

### Public Variables (Safe in Browser)
These are prefixed with `NEXT_PUBLIC_` and will be embedded in the client-side bundle.

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_API_URL` | Core API service URL (backend) | Yes |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth Client ID for Sign-In | Yes |
| `NEXT_PUBLIC_AIRTIME_DAILY_ENABLED` | Enable MTN airtime daily plan (true/false) | No (default: true) |
| `NEXT_PUBLIC_AIRTIME_WEEKLY_ENABLED` | Enable MTN airtime weekly plan (true/false) | No (default: false) |
| `NEXT_PUBLIC_AIRTIME_MONTHLY_ENABLED` | Enable MTN airtime monthly plan (true/false) | No (default: false) |

### Server-Only Variables (Secrets)
These must **NEVER** be prefixed with `NEXT_PUBLIC_`. They stay server-side only.

| Variable | Description | Required |
|----------|-------------|----------|
| `CORE_API_ORIGIN` | Backend origin for Next.js proxy rewrite (e.g., http://3.211.19.155 or https://api.nollywin.com) | Yes |
| `AUTH_BASE_URL` | Auth service URL for X-Client-Token generation | Yes |
| `CLIENT_EMAIL` | Web app client identity email | Yes |
| `CLIENT_IV` | Client encryption IV | Yes |
| `CLIENT_KEY` | Client encryption key | Yes |
| `AIRTIME_API_URL` | MTN airtime subscription API endpoint | Yes |

### Special Variables (Built-in)
| Variable | Description |
|----------|-------------|
| `NODE_ENV` | Set by Next.js (development/production) |

## Vercel Configuration

### 1. Environment Variables in Vercel Dashboard
Add all variables above in: **Project Settings → Environment Variables**

Set appropriate environments for each:
- **Production**: All variables required
- **Preview**: Same as production (for staging branches)
- **Development**: Optional (use .env.local locally)

### 2. Build Configuration
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "installCommand": "npm install",
  "framework": "nextjs"
}
```

### 3. Next.js Proxy Rewrite
The `/core-api/*` path is proxied to the backend via `next.config.ts`:
```typescript
{
  source: "/core-api/:path*",
  destination: `${process.env.CORE_API_ORIGIN}/nollywin/core/:path*`
}
```

This eliminates CORS preflight requests by making API calls same-origin.

## Potential Deployment Issues

### ✅ No Hardcoded URLs
- All API URLs use environment variables with fallbacks
- No `localhost` or `127.0.0.1` references in production code
- Google OAuth uses environment-based client ID

### ✅ No Cookie Issues
- No explicit cookie configuration in code
- Next.js handles cookies automatically with secure defaults
- Auth tokens stored in Zustand (memory) with localStorage persistence

### ✅ CORS Handled
- Browser requests go to same-origin `/core-api/*` path
- Next.js proxy rewrites to actual backend
- No CORS headers needed in client code

### ✅ Google OAuth
- Redirect URIs configured in Google Console must include your Vercel domain
- Update Google OAuth consent screen with production domain
- Client ID is environment-specific (separate for staging/production recommended)

### ⚠️ Action Required Before Production

1. **Google OAuth Setup**
   - Add Vercel domain to authorized JavaScript origins in Google Console
   - Add `https://your-domain.vercel.app` to authorized redirect URIs
   - Update `NEXT_PUBLIC_GOOGLE_CLIENT_ID` if using separate credentials

2. **Backend Configuration**
   - Ensure backend CORS allows your Vercel domain (if direct API calls are made)
   - Verify `/core-api` proxy can reach backend from Vercel servers
   - Update `CORE_API_ORIGIN` to use production backend URL

3. **Payment Callback URLs**
   - Update payment provider callback URLs to point to production domain
   - Test Paystack/MTN airtime flows with actual domain

4. **Client Credentials**
   - Obtain production values for `CLIENT_EMAIL`, `CLIENT_IV`, `CLIENT_KEY` from backend team
   - These differ from development credentials

## Two-Layer Authentication System

Every API request requires **TWO** credentials:

1. **X-Client-Token** (web app identity)
   - Fetched server-side from `/api/client-token` route
   - Uses secret `CLIENT_EMAIL`, `CLIENT_IV`, `CLIENT_KEY`
   - Cached in browser with refresh logic

2. **Authorization: Bearer <token>** (user identity)
   - Obtained from login/registration
   - Stored in Zustand + localStorage

**Missing X-Client-Token causes backend error:**
```
500 "Error invoking subclass method"
```

## Testing Deployment

### Local Production Build
```bash
npm run build
npm run start
```

### Vercel Preview Deployment
```bash
git push origin feature-branch
# Creates preview deployment automatically
```

### Verify on Vercel
1. Check environment variables are set
2. Test user authentication (email, phone, Google)
3. Verify API calls work (check Network tab for 200s)
4. Test admin login and maker-checker flows
5. Confirm payment flows redirect correctly

## Rollback Plan

If deployment fails:
1. Vercel allows instant rollback to previous deployment
2. Go to **Deployments** tab → click previous deployment → **Promote to Production**
3. No code changes needed

## Support

Backend issues:
- Check `CORE_API_ORIGIN` points to correct server
- Verify client credentials are production values
- Check backend logs for CORS or auth errors

Frontend issues:
- Review Vercel function logs
- Check browser console for client-side errors
- Verify environment variables are set correctly
