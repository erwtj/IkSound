// Local CORS proxy for debugging only. Run: npm run proxy
import {createServer} from "node:http";

const port = Number(process.env.PORT) || 8787;

// api.js sends an encoded URL (axios may add a second query, drop it).
// download() sends a raw URL, keep its query.
const targetFrom = (path) => {
    const raw = path.slice(1);
    return /^https?%3a/i.test(raw) ? decodeURIComponent(raw.split('?')[0]) : raw;
};

createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();

    try {
        const url = new URL(targetFrom(req.url));
        // Only Epidemic, so this is not an open proxy
        if (url.protocol !== 'https:' || !/(^|\.)epidemicsound\.com$/.test(url.hostname)) {
            return res.writeHead(403).end('Host not allowed');
        }

        const upstream = await fetch(url);
        const body = Buffer.from(await upstream.arrayBuffer());
        res.writeHead(upstream.status, {
            'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream',
        });
        res.end(body);
        console.log(upstream.status, url.href);
    } catch (error) {
        console.error(error.message);
        res.writeHead(502).end('Proxy error');
    }
}).listen(port, '127.0.0.1', () => console.log(`CORS proxy on http://localhost:${port}/`));
