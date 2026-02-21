const https = require('https');
require('dotenv').config();

const apiKey = process.env.VITE_GEMINI_API_KEY;
if (!apiKey) {
    console.error('API Key missing in .env');
    process.exit(1);
}

const data = JSON.stringify({
    contents: [{
        role: "user",
        parts: [{ text: "Respond with 'Test successful' if you can read this." }]
    }]
});

const options = {
    hostname: 'generativelanguage.googleapis.com',
    port: 443,
    path: `/v1beta/models/gemini-1.5-flash:streamGenerateContent?key=${apiKey}`,
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

console.log('Testing Gemini Streaming API...');

const req = https.request(options, (res) => {
    console.log(`Status Code: ${res.statusCode}`);

    res.on('data', (d) => {
        process.stdout.write(d);
    });
});

req.on('error', (e) => {
    console.error('Request Error:', e);
});

req.write(data);
req.end();
