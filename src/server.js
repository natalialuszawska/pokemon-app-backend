require('dotenv').config();
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const morgan = require('morgan');
const cors = require('cors');

const app = express();

const PORT = process.env.PORT || 4000;
const TARGET = process.env.TARGET;
const API_KEY = process.env.PROXY_API_KEY;

if (!TARGET) {
    console.error('No TARGET in .env');
    process.exit(1);
}

app.use(morgan('dev'));
app.use(cors());
app.use(express.json());

app.use(async (req, res, next) => {
    const key = req.header("x-api-key");
    if (!key || key !== API_KEY) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    next();
});

app.get('/health', (_req, res) => res.json({ ok: true }));
console.log('TARGET =', process.env.TARGET);

app.use('/api',
    createProxyMiddleware({
        target: TARGET,
        changeOrigin: true,
        secure: true,
        pathRewrite: { '^/api': '' },
        onError(err, req, res) {
            console.error('Proxy error:', err.message);
            res.status(502).json({ error: 'Bad gateway', details: err.message });
        },
    })
);

app.listen(PORT, () => {
    console.log(`Proxy listening on http://localhost:${PORT} -> ${TARGET}`);
});