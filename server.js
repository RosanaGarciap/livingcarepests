require('dotenv').config(); // Reading env variables must be the first thing to do
const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger.json');
const connectDB = require('./db_set/connection'); // load the external connection

const app = express();
const port = process.env.PORT || 3000;

// Render (and most hosts) sit behind a proxy: needed for secure cookies
app.set('trust proxy', 1);

// The site still loads if OAuth is not configured yet, but we warn clearly
['JWT_SECRET', 'BASE_URL'].forEach((k) => {
    if (!process.env[k]) console.warn(`Warning: ${k} is not set (login will not work)`);
});
const hasProvider = ['GOOGLE', 'GITHUB'].some((p) => process.env[`${p}_CLIENT_ID`] && process.env[`${p}_CLIENT_SECRET`]);
if (!hasProvider) console.warn('Warning: no login provider configured (set GOOGLE_* and/or GITHUB_* variables)');

// Connects with DB
connectDB();

app.use(cors());
// Receives JSON data
app.use(express.json());
app.use(cookieParser());

// Static frontend: public/index.html -> "/", public/catalog.html -> "/catalog"
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

// Quick check that the server is alive
app.get('/health', (req, res) => {
    res.send("Livingcare pet's webservices dev server");
});

// Swagger documentation
// Host and protocol come from the request (localhost locally, onrender.com on Render),
// so "Try it out" always calls the server you are on and sends your login cookie.
app.use('/api-docs', swaggerUi.serve, (req, res, next) => {
    const doc = { ...swaggerDocument, host: req.get('host'), schemes: [req.protocol] };
    return swaggerUi.setup(doc)(req, res, next);
});

// API routes
app.use('/auth', require('./routes/auth'));
app.use('/animals', require('./routes/index'));
app.use('/adopters', require('./routes/adopters'));

app.listen(port, () => console.log(`server started on port ${port}`));
