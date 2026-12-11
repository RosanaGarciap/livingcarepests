# livingcarepests
## Description
A webpage for animal's shelters.

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env` and fill it in (see "Google OAuth" below).
3. `npm run dev` (or `node server.js`) and open http://localhost:3000

| URL | What |
|---|---|
| `/` | Home (`public/index.html`) |
| `/catalog` | Friends list from MongoDB (`public/catalog.html`) |
| `/animals` | REST API. GET is public; POST, PUT, DELETE and `POST /animals/:id/adopt` need login |
| `/adopters` | Adopters API (all routes need login) |
| `/auth/google`, `/auth/github` | Start the OAuth 2.0 login |
| `/auth/providers` | Which providers are configured |
| `/auth/me`, `/auth/logout` | Current user / sign out |
| `/api-docs` | Swagger |
| `/health` | Server check |

## Login with Google and/or GitHub (OAuth 2.0 authorization code flow)
A login button appears only for the providers that have their `CLIENT_ID` and `CLIENT_SECRET` in `.env`. You need at least one.

### GitHub
1. GitHub > Settings > Developer settings > OAuth Apps > **New OAuth App**.
2. Homepage URL: your `BASE_URL`. Authorization callback URL: `BASE_URL/auth/github/callback`.
3. Copy the Client ID and a new Client Secret to `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`.
4. GitHub allows one callback URL per app: create **two apps** (one for `http://localhost:3000`, one for your Render URL).

### Google
1. https://console.cloud.google.com > create a project > **OAuth consent screen** (External) > add your account under **Test users**.
2. **Credentials > Create credentials > OAuth client ID > Web application**.
3. Authorized redirect URIs (both in the same client): `http://localhost:3000/auth/google/callback` and `https://YOUR-APP.onrender.com/auth/google/callback`.
4. Copy the Client ID and Client Secret to `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.

Flow: `/auth/<provider>` -> provider -> `/auth/<provider>/callback?code=...` -> the server exchanges the code for a token, reads the profile, creates/updates the user in MongoDB (`users`) and sets an httpOnly JWT cookie (7 days).

## Deploy on Render
- Build command: `npm install` / Start command: `npm start`
- Environment variables: `MONGODB_URI`, `BASE_URL` (the Render URL), `GOOGLE_*` and/or `GITHUB_*` credentials, `JWT_SECRET`, `NODE_ENV=production`
- MongoDB Atlas > Network Access: allow `0.0.0.0/0` (Render has no fixed IP).

## Adoption
Each animal has `adoption_status`: `available`, `in_process` or `adopted`. The paw button calls `POST /animals/:id/adopt`, which atomically moves an available animal to `in_process` for the logged-in user. Non-available animals show a locked paw.

## Pending security work (high priority before production)
- [ ] **Validate the Google ID token** (Google only; GitHub has no OpenID Connect) in `routes/auth.js`: verify its signature against Google's public keys (JWKS) and check `iss`, `aud` (must equal `GOOGLE_CLIENT_ID`), `exp`, `nonce` and `email_verified`. Use `google-auth-library` (`verifyIdToken`) or `jose`. Today the server trusts the `userinfo` response (valid, but less strict).
