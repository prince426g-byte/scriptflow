# ScriptFlow — Free YouTube Video & Song Script Generator

Ek 100% free website/app jisme aap kisi bhi **YouTube video, Short, ya YouTube Music song** ka link paste karke uska **saaf script (transcript), timestamps, aur SRT/TXT/MD file** download kar sakte hain — bina kisi paid API key ke.

## Features
- **Zero API Cost**: `youtube-transcript-api` se direct official aur auto-generated captions extract karta hai.
- **Video Info Card**: `yt-dlp` se video ka title, channel, thumbnail, aur duration dikhata hai.
- **Multiple Views**:
  - Clean Script (readable paragraphs)
  - Clickable Timestamps (click karke seedha YouTube ke us second par jayein)
  - Standard `.SRT` subtitle format
- **Live Search & Highlight**: Script ke andar koi bhi lafz foran talaash karein.
- **One-Click Export**: Copy button aur `.TXT`, `.SRT`, `.MD` download buttons.
- **Bilingual UI**: Roman Urdu aur English switch karne ki sahulat.
- **Recent History**: Aapki haaliya scripts browser ke `localStorage` mein save rehti hain.
- **Optional Free AI Fallback**: Jin gano ya videos mein captions nahi hote, unke liye local `faster-whisper` support maujood hai.

## Apne Computer Par Free Kaise Chalayein

1. Virtual environment activate karein aur packages install karein:
```bash
cd scriptflow
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

2. Server start karein:
```bash
uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```

3. Browser mein open karein: `http://localhost:8000`

## Bina Captions Wali Videos / Songs Ke Liye (Optional)
Agar kisi gane ya video ke subtitles disabled hon to aap **free open-source Whisper AI** locally install kar sakte hain:
```bash
pip install faster-whisper
```
Iske baad app mein **"Local Whisper fallback"** checkbox on karein. (Note: Audio processing ke liye `ffmpeg` installed hona zaroori hai.)

## Free Hosting Options
- **Render (Free Tier)**: GitHub repo connect karein -> Web Service -> Build command: `pip install -r requirements.txt` -> Start command: `uvicorn app:app --host 0.0.0.0 --port $PORT`.
- **Hugging Face Spaces (Free Tier)**: Docker ya Python Space banakar yeh folder upload kar dein.
- **Railway / Fly.io**: Free/trial credits ke saath deploy kar sakte hain.
