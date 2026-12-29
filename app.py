"""
ScriptFlow - Free YouTube Video & Song Script / Transcript Generator
Uses 100% free libraries:
  1. youtube-transcript-api (instant captions & auto-subtitles, no API key)
  2. yt-dlp (metadata + fallback subtitle extraction)
  3. Optional local faster-whisper fallback (when installed locally)
"""

from __future__ import annotations

import os
import re
import tempfile
from pathlib import Path
from typing import Any, Optional
from urllib.parse import parse_qs, urlparse

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

app = FastAPI(
    title="ScriptFlow - Free Video & Song Script Generator",
    version="1.0.0",
)

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

# Mount static assets
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

VIDEO_ID_REGEX = re.compile(r"^[A-Za-z0-9_-]{11}$")


class TranscriptRequest(BaseModel):
    url: str = Field(..., description="YouTube or video/song URL")
    language: Optional[str] = Field(
        default="auto",
        description="Preferred language code (e.g. 'ur', 'hi', 'en', or 'auto')",
    )
    use_whisper_fallback: bool = Field(
        default=False,
        description="Use local faster-whisper if no subtitles exist (requires faster-whisper)",
    )


def extract_youtube_id(url: str) -> Optional[str]:
    """Extract the 11-character YouTube video ID from common URL formats."""
    url = url.strip()
    if not url:
        return None
    if VIDEO_ID_REGEX.match(url):
        return url

    if not re.match(r"^https?://", url, re.IGNORECASE):
        url = "https://" + url

    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    if host.startswith("www."):
        host = host[4:]
    if host.startswith("m."):
        host = host[2:]

    if host == "youtu.be":
        candidate = parsed.path.lstrip("/").split("/")[0]
        return candidate if VIDEO_ID_REGEX.match(candidate) else None

    if host in ("youtube.com", "music.youtube.com", "youtube-nocookie.com"):
        if parsed.path == "/watch":
            qs = parse_qs(parsed.query)
            candidate = qs.get("v", [""])[0]
            return candidate if VIDEO_ID_REGEX.match(candidate) else None
        for prefix in ("/shorts/", "/embed/", "/live/", "/v/"):
            if parsed.path.startswith(prefix):
                candidate = parsed.path[len(prefix) :].split("/")[0]
                return candidate if VIDEO_ID_REGEX.match(candidate) else None

    return None


def format_timestamp(seconds: float) -> str:
    """Format seconds into MM:SS or HH:MM:SS."""
    total = max(0, int(seconds))
    hrs = total // 3600
    mins = (total % 3600) // 60
    secs = total % 60
    if hrs > 0:
        return f"{hrs:02d}:{mins:02d}:{secs:02d}"
    return f"{mins:02d}:{secs:02d}"


def format_srt_timestamp(seconds: float) -> str:
    """Format seconds into SRT timestamp HH:MM:SS,mmm."""
    total_ms = max(0, int(round(seconds * 1000)))
    hrs = total_ms // 3_600_000
    rem = total_ms % 3_600_000
    mins = rem // 60_000
    rem %= 60_000
    secs = rem // 1000
    ms = rem % 1000
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{ms:03d}"


def build_clean_script(segments: list[dict[str, Any]]) -> str:
    """Join caption segments into clean, readable paragraphs."""
    if not segments:
        return ""
    paragraphs: list[str] = []
    current_words: list[str] = []
    last_end = 0.0

    for seg in segments:
        text = re.sub(r"\s+", " ", str(seg.get("text", ""))).strip()
        if not text:
            continue
        start = float(seg.get("start", 0.0))
        duration = float(seg.get("duration", 0.0))

        gap = start - last_end if last_end > 0 else 0.0
        if current_words and (gap > 2.2 or len(" ".join(current_words)) > 420):
            paragraphs.append(" ".join(current_words))
            current_words = []

        current_words.append(text)
        last_end = max(last_end, start + duration)

    if current_words:
        paragraphs.append(" ".join(current_words))

    return "\n\n".join(paragraphs)


def build_srt(segments: list[dict[str, Any]]) -> str:
    """Convert transcript segments to standard SRT format."""
    lines: list[str] = []
    for idx, seg in enumerate(segments, start=1):
        start = float(seg.get("start", 0.0))
        duration = max(0.5, float(seg.get("duration", 2.0)))
        end = start + duration
        text = re.sub(r"\s+", " ", str(seg.get("text", ""))).strip()
        lines.append(
            f"{idx}\n{format_srt_timestamp(start)} --> {format_srt_timestamp(end)}\n{text}"
        )
    return "\n\n".join(lines)


def fetch_video_metadata(url: str, video_id: Optional[str]) -> dict[str, Any]:
    """Fetch video title, channel, duration, and thumbnail using yt-dlp (no download)."""
    meta: dict[str, Any] = {
        "title": f"Video {video_id}" if video_id else "Video",
        "channel": "",
        "duration": None,
        "duration_formatted": "",
        "thumbnail": f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg"
        if video_id
        else "",
        "webpage_url": url,
    }
    try:
        import yt_dlp  # type: ignore

        ydl_opts = {
            "quiet": True,
            "no_warnings": True,
            "skip_download": True,
            "extract_flat": False,
        }
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            if isinstance(info, dict):
                meta["title"] = info.get("title") or meta["title"]
                meta["channel"] = (
                    info.get("uploader") or info.get("channel") or meta["channel"]
                )
                duration = info.get("duration")
                if duration is not None:
                    meta["duration"] = int(duration)
                    meta["duration_formatted"] = format_timestamp(float(duration))
                meta["thumbnail"] = info.get("thumbnail") or meta["thumbnail"]
                meta["webpage_url"] = info.get("webpage_url") or meta["webpage_url"]
    except Exception:
        # Metadata failure should never block transcript extraction
        pass
    return meta


def normalize_segments(raw_items: Any) -> list[dict[str, Any]]:
    """Normalize snippet objects (v1.x) or dicts (v0.6.x) into uniform dicts."""
    segments: list[dict[str, Any]] = []
    for item in raw_items:
        if isinstance(item, dict):
            text = str(item.get("text", "")).strip()
            start = float(item.get("start", 0.0))
            duration = float(item.get("duration", 0.0))
        else:
            text = str(getattr(item, "text", "")).strip()
            start = float(getattr(item, "start", 0.0))
            duration = float(getattr(item, "duration", 0.0))
        if not text:
            continue
        segments.append(
            {
                "text": text,
                "start": round(start, 2),
                "duration": round(duration, 2),
                "timestamp": format_timestamp(start),
            }
        )
    return segments


def fetch_youtube_transcript(
    video_id: str, preferred_lang: str
) -> tuple[list[dict[str, Any]], dict[str, Any], list[dict[str, Any]]]:
    """
    Fetch transcript from YouTube using youtube-transcript-api.
    Compatible with both v0.6.x and v1.x APIs.
    Returns (segments, selected_track_info, available_tracks).
    """
    from youtube_transcript_api import YouTubeTranscriptApi  # type: ignore

    # Support both v1.x instance API and v0.6.x classmethod API
    if hasattr(YouTubeTranscriptApi, "list_transcripts"):
        transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
    else:
        api = YouTubeTranscriptApi()
        transcript_list = api.list(video_id)

    tracks = list(transcript_list)
    available_tracks: list[dict[str, Any]] = []
    for tr in tracks:
        available_tracks.append(
            {
                "language": getattr(tr, "language", ""),
                "language_code": getattr(tr, "language_code", ""),
                "is_generated": bool(getattr(tr, "is_generated", False)),
                "is_translatable": bool(getattr(tr, "is_translatable", False)),
            }
        )

    chosen = None
    pref = (preferred_lang or "auto").strip().lower()

    if pref and pref != "auto":
        # Prefer manual caption in requested language, then auto-generated
        for tr in tracks:
            if tr.language_code.lower() == pref and not tr.is_generated:
                chosen = tr
                break
        if chosen is None:
            for tr in tracks:
                if tr.language_code.lower() == pref:
                    chosen = tr
                    break
        if chosen is None:
            for tr in tracks:
                if tr.language_code.lower().startswith(pref):
                    chosen = tr
                    break

    if chosen is None:
        # Auto priority: manual Urdu/Hindi/English -> any manual -> auto ur/hi/en -> first available
        priority_codes = ["ur", "hi", "en", "en-us", "en-gb"]
        for code in priority_codes:
            for tr in tracks:
                if tr.language_code.lower() == code and not tr.is_generated:
                    chosen = tr
                    break
            if chosen is not None:
                break
        if chosen is None:
            for tr in tracks:
                if not tr.is_generated:
                    chosen = tr
                    break
        if chosen is None:
            for code in priority_codes:
                for tr in tracks:
                    if tr.language_code.lower() == code:
                        chosen = tr
                        break
                if chosen is not None:
                    break
        if chosen is None and tracks:
            chosen = tracks[0]

    if chosen is None:
        raise ValueError("Is video ke liye koi caption ya subtitle nahi mila.")

    fetched = chosen.fetch()
    segments = normalize_segments(fetched)
    selected_info = {
        "language": getattr(chosen, "language", ""),
        "language_code": getattr(chosen, "language_code", ""),
        "is_generated": bool(getattr(chosen, "is_generated", False)),
        "source": "youtube_captions",
    }
    return segments, selected_info, available_tracks


def is_whisper_available() -> bool:
    """Check if local faster-whisper is installed."""
    try:
        import faster_whisper  # type: ignore  # noqa: F401

        return True
    except Exception:
        return False


def transcribe_audio_file_with_whisper(
    audio_path: str, language: Optional[str] = None
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Transcribe a local audio or video file using free faster-whisper."""
    from faster_whisper import WhisperModel  # type: ignore

    model_size = os.environ.get("WHISPER_MODEL", "base")
    model = WhisperModel(model_size, device="cpu", compute_type="int8")

    lang_arg = None
    if language and language.strip().lower() not in ("", "auto"):
        lang_arg = language.strip().lower()

    raw_segments, info_meta = model.transcribe(
        audio_path,
        language=lang_arg,
        vad_filter=True,
    )

    segments: list[dict[str, Any]] = []
    for seg in raw_segments:
        text = seg.text.strip()
        if not text:
            continue
        segments.append(
            {
                "text": text,
                "start": round(float(seg.start), 2),
                "duration": round(max(0.5, float(seg.end - seg.start)), 2),
                "timestamp": format_timestamp(float(seg.start)),
            }
        )

    detected_lang = getattr(info_meta, "language", None) or lang_arg or "auto"
    selected_info = {
        "language": detected_lang,
        "language_code": detected_lang,
        "is_generated": True,
        "source": "faster_whisper_local",
    }
    return segments, selected_info


def transcribe_with_local_whisper(
    url: str, language: Optional[str] = None
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """
    Free local AI transcription fallback using yt-dlp + faster-whisper.
    Works for songs and videos even when captions are disabled.
    """
    import yt_dlp  # type: ignore

    with tempfile.TemporaryDirectory() as tmpdir:
        out_tmpl = os.path.join(tmpdir, "audio.%(ext)s")
        ydl_opts = {
            "format": "bestaudio/best",
            "outtmpl": out_tmpl,
            "quiet": True,
            "no_warnings": True,
        }
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            audio_path = ydl.prepare_filename(info)

        return transcribe_audio_file_with_whisper(audio_path, language=language)


@app.get("/")
async def index() -> FileResponse:
    return FileResponse(str(STATIC_DIR / "index.html"))


@app.get("/api/health")
async def health() -> JSONResponse:
    return JSONResponse(
        {
            "status": "ok",
            "whisper_available": is_whisper_available(),
        }
    )


@app.post("/api/transcript")
async def get_transcript(payload: TranscriptRequest) -> JSONResponse:
    url = (payload.url or "").strip()
    if not url:
        raise HTTPException(
            status_code=400,
            detail="Meharbani karke pehle YouTube ya video ka link paste karein.",
        )

    video_id = extract_youtube_id(url)
    metadata = fetch_video_metadata(url, video_id)

    segments: list[dict[str, Any]] = []
    selected_track: dict[str, Any] = {}
    available_tracks: list[dict[str, Any]] = []
    caption_error: Optional[str] = None

    if video_id:
        try:
            segments, selected_track, available_tracks = fetch_youtube_transcript(
                video_id, payload.language or "auto"
            )
        except Exception as exc:
            caption_error = str(exc)

    # Optional fallback to local faster-whisper for videos/songs without captions
    if not segments and payload.use_whisper_fallback:
        if not is_whisper_available():
            raise HTTPException(
                status_code=422,
                detail=(
                    "Is video mein captions nahi mile, aur local faster-whisper installed nahi hai. "
                    "Free AI transcription ke liye 'pip install faster-whisper' run karein."
                ),
            )
        try:
            segments, selected_track = transcribe_with_local_whisper(
                url, language=payload.language
            )
        except Exception as exc:
            err_str = str(exc)
            lower_err = err_str.lower()
            if (
                "sign in to confirm" in lower_err
                or "not a bot" in lower_err
                or "http error 403" in lower_err
                or "forbidden" in lower_err
            ):
                raise HTTPException(
                    status_code=403,
                    detail=(
                        "YouTube ne is cloud server se direct audio download karne par pabandi (403 Forbidden / bot-check) laga di hai. "
                        "Aasaan aur 100% free hal: upar 'Upload Audio/Video' tab par click karein aur apni MP3/MP4/M4A/WAV file "
                        "upload karke local Whisper AI se script bana lein — ya yeh app apne computer par run karein."
                    ),
                )
            raise HTTPException(
                status_code=500,
                detail=f"Audio transcription mein masla aaya: {err_str}",
            )

    if not segments:
        if not video_id:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Yeh valid YouTube link nahi lag raha. Baraye meharbani youtube.com/watch?v=... "
                    "ya youtu.be/... link paste karein. Non-YouTube links ke liye local Whisper enable karein."
                ),
            )
        msg = "Is YouTube video ke liye captions/subtitles dastiyab nahi hain."
        if caption_error:
            lower_err = caption_error.lower()
            if "disabled" in lower_err:
                msg = "Is video ke captions owner ne band (disabled) kiye hue hain."
            elif "no transcripts" in lower_err or "not find" in lower_err:
                msg = "Is video/song mein abhi koi subtitles nahi mile."
            elif "unavailable" in lower_err or "private" in lower_err:
                msg = "Yeh video private ya unavailable hai."
            elif "connection" in lower_err or "max retries" in lower_err or "timed out" in lower_err:
                msg = "YouTube se connect nahi ho saka. Internet ya network check karein."
        raise HTTPException(
            status_code=404,
            detail=f"{msg} Bina captions wali videos/songs ke liye aap free local Whisper (faster-whisper) istemal kar sakte hain.",
        )

    clean_script = build_clean_script(segments)
    srt_content = build_srt(segments)
    word_count = len(clean_script.split())
    reading_minutes = max(1, round(word_count / 200))

    return JSONResponse(
        {
            "video_id": video_id,
            "metadata": metadata,
            "track": selected_track,
            "available_tracks": available_tracks,
            "segments": segments,
            "script": clean_script,
            "srt": srt_content,
            "stats": {
                "words": word_count,
                "segments": len(segments),
                "reading_minutes": reading_minutes,
            },
            "whisper_available": is_whisper_available(),
        }
    )


ALLOWED_MEDIA_EXTS = {
    ".mp3",
    ".wav",
    ".m4a",
    ".mp4",
    ".webm",
    ".ogg",
    ".flac",
    ".mkv",
    ".mov",
    ".aac",
}


@app.post("/api/transcribe-file")
async def transcribe_file(
    file: UploadFile = File(...),
    language: str = Form("auto"),
) -> JSONResponse:
    if not is_whisper_available():
        raise HTTPException(
            status_code=422,
            detail="Local faster-whisper installed nahi hai. Free AI transcription ke liye 'pip install faster-whisper' run karein.",
        )

    filename = file.filename or "uploaded_media"
    suffix = Path(filename).suffix.lower() or ".mp3"
    if suffix not in ALLOWED_MEDIA_EXTS:
        raise HTTPException(
            status_code=400,
            detail="Sirf audio ya video files allowed hain (MP3, WAV, M4A, MP4, WEBM, OGG, FLAC, MKV, MOV).",
        )

    with tempfile.TemporaryDirectory() as tmpdir:
        temp_path = os.path.join(tmpdir, f"upload{suffix}")
        try:
            content = await file.read()
            if not content:
                raise HTTPException(status_code=400, detail="Upload ki gayi file khaali hai.")
            with open(temp_path, "wb") as out:
                out.write(content)
            segments, selected_track = transcribe_audio_file_with_whisper(
                temp_path, language=language
            )
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(
                status_code=500,
                detail=f"File transcription mein masla aaya: {exc}",
            )

    if not segments:
        raise HTTPException(
            status_code=404,
            detail="Is file mein koi clear aawaz ya lyrics nahi mile.",
        )

    clean_script = build_clean_script(segments)
    srt_content = build_srt(segments)
    word_count = len(clean_script.split())
    reading_minutes = max(1, round(word_count / 200))
    display_title = Path(filename).stem

    return JSONResponse(
        {
            "video_id": None,
            "metadata": {
                "title": display_title,
                "channel": "Uploaded File",
                "duration": None,
                "duration_formatted": "",
                "thumbnail": "",
                "webpage_url": "",
            },
            "track": selected_track,
            "available_tracks": [],
            "segments": segments,
            "script": clean_script,
            "srt": srt_content,
            "stats": {
                "words": word_count,
                "segments": len(segments),
                "reading_minutes": reading_minutes,
            },
            "whisper_available": True,
        }
    )
