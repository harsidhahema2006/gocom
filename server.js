import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fetch from 'node-fetch';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Proxy route for Hugging Face Inference API (OpenAI-compatible router)
app.post('/api/ai-simulate', async (req, res) => {
    const { contents } = req.body;
    const hfKey = process.env.HF_API_KEY;

    if (!hfKey) {
        return res.status(500).json({ error: 'Backend configuration error: HF API key missing.' });
    }

    // Convert Gemini-style contents into OpenAI-style messages
    const messages = contents.map(m => ({
        role: m.role === 'model' ? 'assistant' : 'user',
        content: m.parts.map(p => p.text).join(''),
    }));

    try {
        const response = await fetch(
            'https://router.huggingface.co/v1/chat/completions',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${hfKey}`,
                },
                body: JSON.stringify({
                    model: 'Qwen/Qwen2.5-72B-Instruct',
                    messages,
                    max_tokens: 512,
                    temperature: 0.7,
                }),
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            console.error('HF API error:', response.status, errorText);
            return res.status(response.status).json({ error: 'Hugging Face API call failed', details: errorText });
        }

        const data = await response.json();

        // HF router uses OpenAI-compatible format: choices[0].message.content
        const generatedText = (data?.choices?.[0]?.message?.content || '').trim();

        res.json({ text: generatedText || 'No response generated.' });
    } catch (error) {
        console.error('Error in /api/ai-simulate:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Proxy route for Piston code execution
app.post('/api/execute-code', async (req, res) => {
    try {
        const response = await fetch('https://emkc.org/api/v2/piston/execute', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(req.body),
        });

        const text = await response.text();
        // Proxy status and body back to the client
        res.status(response.status).send(text);
    } catch (error) {
        console.error('Error in /api/execute-code:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Serve frontend in production
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

// Catch-all to serve index.html for React Router
app.get('/*splat', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT}`);
});
