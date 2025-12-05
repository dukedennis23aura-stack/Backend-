const express = require('express');
const cors = require('cors');
const multer = require('multer');
const dotenv = require('dotenv');
const { OpenAI } = require('openai');

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());

const upload = multer({ storage: multer.memoryStorage() });

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.post('/api/voice', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Missing audio file' });
    }

    const lang = (req.body.lang || 'bn').toLowerCase();

    // 1) Transcribe audio with Whisper
    const transcription = await openai.audio.transcriptions.create({
      file: {
        name: 'audio.webm',
        type: req.file.mimetype || 'audio/webm',
        data: req.file.buffer
      },
      model: 'whisper-1',
      language: lang === 'bn' ? 'bn' : 'en'
    });

    const transcript = (transcription.text || '').trim();

    if (!transcript) {
      return res.status(500).json({ error: 'Empty transcript from Whisper' });
    }

    // 2) Get AI reply text using Chat Completions
    const systemPromptBn = 'তুমি একজন সহায়ক বাংলাদেশি কৃষি সহকারী। সহজ ভাষায় ছোট (২-৩ লাইনের) উত্তর দেবে।';
    const systemPromptEn = 'You are a helpful agricultural assistant in Bangladesh. Answer briefly (2-3 sentences).';

    const chat = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: lang === 'bn' ? systemPromptBn : systemPromptEn },
        { role: 'user', content: transcript }
      ],
      temperature: 0.7,
      max_tokens: 300
    });

    const replyText = (chat.choices?.[0]?.message?.content || '').trim();

    // 3) Generate TTS audio for reply text (optional but recommended)
    let audioBase64 = null;
    try {
      const tts = await openai.audio.speech.create({
        model: 'gpt-4o-mini-tts',
        voice: lang === 'bn' ? 'alloy' : 'alloy',
        format: 'mp3',
        input: replyText || transcript
      });

      // Node client returns a Uint8Array/Buffer
      const buffer = Buffer.from(await tts.arrayBuffer());
      audioBase64 = buffer.toString('base64');
    } catch (e) {
      console.error('TTS generation failed:', e);
    }

    return res.json({
      transcript,
      replyText,
      // Frontend can build a data URL from this if desired
      audioBase64
    });
  } catch (e) {
    console.error('Voice API error:', e);
    return res.status(500).json({ error: e.message || 'Internal server error' });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(port, () => {
  console.log(`Voice server listening on port ${port}`);
});
