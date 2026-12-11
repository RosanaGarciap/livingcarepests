const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getUser, COOKIE } = require('../middleware/auth');

const router = express.Router();
const isProd = process.env.NODE_ENV === 'production';
const WEEK = 7 * 24 * 60 * 60 * 1000;
const env = (k) => process.env[k];

// Each provider: credentials, endpoints (overridable with env vars, handy for tests),
// how to ask for the token and how to turn its profile into { id, name, email, avatar }.
const providers = {
    google: {
        name: 'Google',
        clientId: () => env('GOOGLE_CLIENT_ID'),
        clientSecret: () => env('GOOGLE_CLIENT_SECRET'),
        authorizeUrl: () => env('GOOGLE_AUTHORIZE_URL') || 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenUrl: () => env('GOOGLE_TOKEN_URL') || 'https://oauth2.googleapis.com/token',
        profileUrl: () => env('GOOGLE_USERINFO_URL') || 'https://openidconnect.googleapis.com/v1/userinfo',
        authParams: { response_type: 'code', scope: 'openid profile email', prompt: 'select_account' },
        // Google wants form-encoded data
        tokenRequest: (p) => ({
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
            body: new URLSearchParams({ ...p, grant_type: 'authorization_code' }).toString()
        }),
        profileHeaders: {},
        normalize: (d) => ({ id: d.sub, name: d.name || d.email, email: d.email, avatar: d.picture })
    },
    github: {
        name: 'GitHub',
        clientId: () => env('GITHUB_CLIENT_ID'),
        clientSecret: () => env('GITHUB_CLIENT_SECRET'),
        authorizeUrl: () => env('GITHUB_AUTHORIZE_URL') || 'https://github.com/login/oauth/authorize',
        tokenUrl: () => env('GITHUB_TOKEN_URL') || 'https://github.com/login/oauth/access_token',
        profileUrl: () => env('GITHUB_API_URL') || 'https://api.github.com/user',
        authParams: { scope: 'read:user' },
        tokenRequest: (p) => ({
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(p)
        }),
        profileHeaders: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'livingcare-pets' },
        normalize: (d) => ({ id: d.id, name: d.name || d.login, email: d.email, avatar: d.avatar_url })
    }
};

const isConfigured = (p) => Boolean(p.clientId() && p.clientSecret() && env('JWT_SECRET'));
const baseUrl = () => (env('BASE_URL') || `http://localhost:${env('PORT') || 3000}`).replace(/\/$/, '');
const cookieOpts = (maxAge) => ({ httpOnly: true, sameSite: 'lax', secure: isProd, maxAge });

// Which login buttons should the frontend show?
router.get('/providers', (req, res) => {
    const list = Object.entries(providers)
        .filter(([, p]) => isConfigured(p))
        .map(([id, p]) => ({ id, name: p.name }));
    res.json({ providers: list });
});

// Who am I? (the frontend uses it to show the user or the Sign in buttons)
router.get('/me', (req, res) => {
    res.json({ user: getUser(req) });
});

router.post('/logout', (req, res) => {
    res.clearCookie(COOKIE);
    res.status(204).send();
});

// STEP 1: send the user to the provider  (/auth/google or /auth/github)
router.get('/:provider', (req, res) => {
    const p = providers[req.params.provider];
    if (!p) return res.status(404).json({ error: 'Unknown login provider' });
    if (!isConfigured(p)) return res.status(503).json({ error: 'This login is not configured on the server' });

    const state = crypto.randomBytes(16).toString('hex'); // protects against CSRF
    res.cookie('lcp_state', state, cookieOpts(10 * 60 * 1000));

    const url = new URL(p.authorizeUrl());
    url.searchParams.set('client_id', p.clientId());
    url.searchParams.set('redirect_uri', `${baseUrl()}/auth/${req.params.provider}/callback`);
    url.searchParams.set('state', state);
    Object.entries(p.authParams).forEach(([k, v]) => url.searchParams.set(k, v));
    res.redirect(url.toString());
});

// STEP 2: the provider sends the user back with ?code=...
router.get('/:provider/callback', async (req, res) => {
    try {
        const key = req.params.provider;
        const p = providers[key];
        if (!p) return res.status(404).json({ error: 'Unknown login provider' });
        if (!isConfigured(p)) return res.status(503).json({ error: 'This login is not configured on the server' });

        const { code, state } = req.query;
        if (!code || !state || state !== req.cookies.lcp_state) {
            return res.status(400).json({ error: 'Invalid OAuth state' });
        }
        res.clearCookie('lcp_state');

        // Exchange the code for an access token
        const tokenRes = await fetch(p.tokenUrl(), {
            method: 'POST',
            ...p.tokenRequest({
                code,
                client_id: p.clientId(),
                client_secret: p.clientSecret(),
                redirect_uri: `${baseUrl()}/auth/${key}/callback`
            })
        });
        const tokenData = await tokenRes.json();
        if (!tokenData.access_token) {
            return res.status(502).json({ error: 'The provider did not return an access token' });
        }

        // TODO (SECURITY, HIGH PRIORITY before production) - Google only:
        // validate tokenData.id_token (JWT signed by Google). Verify its signature with Google's
        // public keys (https://www.googleapis.com/oauth2/v3/certs) and check
        //   iss in ['https://accounts.google.com', 'accounts.google.com'],
        //   aud === GOOGLE_CLIENT_ID, exp, (ideally) nonce, email_verified.
        // Libraries: google-auth-library (verifyIdToken) or jose (createRemoteJWKSet).
        // GitHub does not offer OpenID Connect, so there is no ID token to validate there.

        // Read the profile
        const profileRes = await fetch(p.profileUrl(), {
            headers: { ...p.profileHeaders, 'Authorization': `Bearer ${tokenData.access_token}` }
        });
        const profile = p.normalize(await profileRes.json());
        if (!profile.id) {
            return res.status(502).json({ error: 'Could not read the profile' });
        }

        // Create the user on first login, update it afterwards
        const user = await User.findOneAndUpdate(
            { provider: key, providerId: String(profile.id) },
            { $set: { email: profile.email, name: profile.name, avatar: profile.avatar } },
            { upsert: true, new: true }
        );

        const token = jwt.sign(
            { id: user._id.toString(), provider: key, name: user.name, email: user.email, avatar: user.avatar },
            env('JWT_SECRET'),
            { expiresIn: '7d' }
        );
        res.cookie(COOKIE, token, cookieOpts(WEEK));
        res.redirect('/catalog');
    } catch (err) {
        res.status(500).json({ error: 'Login failed' });
    }
});

module.exports = router;
