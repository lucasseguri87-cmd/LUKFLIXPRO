#!/usr/bin/env python3
"""
LUKFLIXPRO — локальный Netflix-клон
Сканирует папки media/serials и media/movies,
отдаёт красивый UI и стримит видео.
"""

import os
import hmac
import re
import json
import mimetypes
import time
from datetime import date
import urllib.request
from pathlib import Path
from functools import wraps

from flask import (
    Flask, render_template, request, jsonify,
    send_from_directory, Response, abort, redirect, url_for
)
from werkzeug.utils import secure_filename

# ─── Конфиг ───────────────────────────────────────────────────────────────────
BASE_DIR = Path(__file__).resolve().parent
MEDIA_DIR = BASE_DIR / "media"
SERIALS_DIR = MEDIA_DIR / "serials"
MOVIES_DIR = MEDIA_DIR / "movies"

# Разрешённые расширения видео
VIDEO_EXT = {".mp4", ".mkv", ".avi", ".webm", ".mov", ".m4v"}
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp"}

# Простая «авторизация» для админ-панели (поменяй пароль!)
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "")

app = Flask(__name__, static_folder="static", template_folder="templates")
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024 * 1024  # 10 GB

SUPABASE_URL = os.environ.get("SUPABASE_URL", "").strip().rstrip("/")
SUPABASE_KEY = os.environ.get("SUPABASE_ANON_KEY", "").strip()
_tokens_ok = {}  # token -> validade do cache


@app.context_processor
def supabase_config():
    return {"supabase_url": SUPABASE_URL, "supabase_key": SUPABASE_KEY}


def has_account():
    token = request.cookies.get("lk_token", "")
    if not token:
        return False
    now = time.time()
    if _tokens_ok.get(token, 0) > now:
        return True
    try:
        req = urllib.request.Request(f"{SUPABASE_URL}/auth/v1/user", headers={"apikey": SUPABASE_KEY, "Authorization": f"Bearer {token}"})
        with urllib.request.urlopen(req, timeout=10) as res:
            if res.status != 200:
                return False
    except (OSError, ValueError):
        return False
    if len(_tokens_ok) > 1000:
        _tokens_ok.clear()
    _tokens_ok[token] = now + 300
    return True


@app.before_request
def only_members():
    """Vídeos só para quem tem conta. Capas continuam públicas."""
    if not (SUPABASE_URL and SUPABASE_KEY):
        return None
    path = request.path
    if path.startswith("/watch/"):
        if not has_account():
            return redirect(url_for("account", next=path))
    elif path.startswith("/stream/") or (path.startswith("/media/") and Path(path).suffix.lower() in VIDEO_EXT):
        if not has_account():
            abort(401)


@app.route("/conta")
def account():
    return render_template("account.html", site_name="LUKFLIXPRO")

@app.route("/premium")
def premium():
    return render_template("premium.html", site_name="LUKFLIXPRO", plans=[
        {"name": "Mensal", "price": "5,90", "period": "mês", "url": os.environ.get("PREMIUM_MONTHLY_URL", "")},
        {"name": "Anual", "price": "19,99", "period": "ano", "url": os.environ.get("PREMIUM_YEARLY_URL", "")},
    ])


@app.before_request
def protect_admin():
    if request.path == "/admin" or (request.path.startswith("/api/") and request.method != "GET"):
        auth = request.authorization
        if not ADMIN_PASSWORD or not auth or auth.username != "admin" or not hmac.compare_digest((auth.password or "").encode(), ADMIN_PASSWORD.encode()):
            return Response("Acesso administrativo restrito", 401, {"WWW-Authenticate": 'Basic realm="LUKFLIXPRO"'})


# Создаём папки, если их нет
SERIALS_DIR.mkdir(parents=True, exist_ok=True)
MOVIES_DIR.mkdir(parents=True, exist_ok=True)


# ─── Утилиты ──────────────────────────────────────────────────────────────────

def natural_key(s: str):
    """Сортировка: S1E2 перед S1E10"""
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", s)]


def scan_serials() -> list[dict]:
    """
    Структура:
    media/serials/
        Peaky Blinders/
            S1E1.mp4
            S1E2.mp4
            poster.jpg   (опционально)
            ...
    """
    result = []
    if not SERIALS_DIR.exists():
        return result

    for show_dir in sorted(SERIALS_DIR.iterdir(), key=lambda p: p.name.lower()):
        if not show_dir.is_dir():
            continue

        episodes = []
        poster = None

        for f in sorted(show_dir.iterdir(), key=lambda p: natural_key(p.name)):
            if f.suffix.lower() in VIDEO_EXT:
                match = re.search(r"[Ss](\d+)[Ee](\d+)", f.stem)
                if match:
                    season, ep = int(match.group(1)), int(match.group(2))
                    title = f"S{season:02d}E{ep:02d}"
                else:
                    season, ep = 0, 0
                    title = f"Episódio {len(episodes) + 1}"  # não expõe o nome do arquivo

                rel_path = str(f.relative_to(MEDIA_DIR)).replace("\\", "/")
                ep_key = title if (season or ep) else f.stem
                episodes.append({
                    "id": f"{show_dir.name}/{f.name}",
                    "key": ep_key,
                    "title": title,
                    "filename": f.name,
                    "season": season,
                    "episode": ep,
                    "size_mb": round(f.stat().st_size / (1024 * 1024), 1),
                    "path": rel_path,
                    "watch_url": f"/watch/serial/{show_dir.name}/{ep_key}",
                })
            elif f.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"} and "poster" in f.name.lower():
                poster = poster_url(f)

        if episodes:
            seasons = {}
            for ep in episodes:
                s = ep["season"] or 1
                seasons.setdefault(s, []).append(ep)

            result.append({
                "type": "serial",
                "date": release_date(show_dir),
                "id": show_dir.name,
                "title": show_dir.name,
                "poster": poster or "/static/img/placeholder-serial.svg",
                "mini": (show_dir / ".minidrama").exists() and not (show_dir / ".frutas").exists(),
                "fruits": (show_dir / ".frutas").exists(),
                "episodes_count": len(episodes),
                "seasons": sorted(seasons.keys()),
                "episodes": episodes,
                "seasons_data": seasons,
            })

    return result


def scan_movies() -> list[dict]:
    result = []
    if not MOVIES_DIR.exists():
        return result

    for item in sorted(MOVIES_DIR.iterdir(), key=lambda p: p.name.lower()):
        if item.is_dir():
            video = None
            poster = None
            for f in item.iterdir():
                if f.suffix.lower() in VIDEO_EXT and video is None:
                    video = f
                elif f.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"} and "poster" in f.name.lower():
                    poster = poster_url(f)

            if video:
                rel_path = str(video.relative_to(MEDIA_DIR)).replace("\\", "/")
                result.append({
                    "type": "movie",
                    "date": release_date(item),
                    "id": item.name,
                    "title": item.name,
                    "poster": poster or "/static/img/placeholder-movie.svg",
                    "filename": video.name,
                    "size_mb": round(video.stat().st_size / (1024 * 1024), 1),
                    "path": rel_path,
                    "watch_url": f"/watch/movie/{item.name}",
                })
        elif item.suffix.lower() in VIDEO_EXT:
            rel_path = str(item.relative_to(MEDIA_DIR)).replace("\\", "/")
            result.append({
                "type": "movie",
                "id": item.stem,
                "title": item.stem,
                "poster": "/static/img/placeholder-movie.svg",
                "filename": item.name,
                "size_mb": round(item.stat().st_size / (1024 * 1024), 1),
                "path": rel_path,
                "watch_url": f"/watch/movie/{item.stem}",
            })

    return result


def get_all_content():
    return {
        "serials": scan_serials(),
        "movies": scan_movies(),
    }


def find_episode_neighbors(show: dict, current_rel_path: str):
    """Возвращает (prev, next) эпизоды сериала относительно текущего файла."""
    eps_sorted = sorted(show["episodes"], key=lambda e: (e["season"], e["episode"]))
    idx = next((i for i, e in enumerate(eps_sorted) if e["path"] == current_rel_path), None)
    if idx is None:
        return None, None
    prev_ep = eps_sorted[idx - 1] if idx > 0 else None
    next_ep = eps_sorted[idx + 1] if idx < len(eps_sorted) - 1 else None
    return prev_ep, next_ep


# ─── Роуты страниц ────────────────────────────────────────────────────────────

@app.route("/")
def index():
    content = get_all_content()
    return render_template("index.html",
                           serials=content["serials"],
                           movies=content["movies"],
                           site_name="LUKFLIXPRO")


def _render_player(*, title, media_path, stream_url, back_url,
                   poster=None, show_title=None, episode_label=None,
                   next_episode=None, prev_episode=None, storage_key=None):
    return render_template(
        "player.html",
        title=title,
        show_title=show_title,
        episode_label=episode_label,
        media_path=media_path,
        stream_url=stream_url,
        back_url=back_url,
        poster=poster,
        next_episode=next_episode,
        prev_episode=prev_episode,
        storage_key=storage_key or media_path,
        site_name="LUKFLIXPRO",
    )


@app.route("/watch/movie/<path:movie_id>")
def watch_movie(movie_id):
    """Чистый URL: /watch/movie/The Gentlemen"""
    movies = scan_movies()
    movie = next((m for m in movies if m["id"] == movie_id), None)
    if not movie:
        abort(404)

    return _render_player(
        title=movie["title"],
        media_path=movie["path"],
        stream_url=f"/stream/{movie['path']}",
        back_url="/",
        poster=movie.get("poster"),
        storage_key=f"movie:{movie_id}",
    )


@app.route("/watch/<path:legacy_path>")
def watch_legacy(legacy_path):
    """Редирект со старых URL вида /watch/movies/.../file.mp4 на чистые."""
    parts = Path(legacy_path).parts
    if not parts:
        abort(404)

    # /watch/movies/The Gentlemen/movie.mp4  или  /watch/movies/The Gentlemen.mp4
    if parts[0] == "movies":
        if len(parts) >= 2:
            # папка: movies/Title/file.mp4 → Title
            # файл:  movies/Title.mp4 → Title
            movie_id = parts[1] if len(parts) > 2 or Path(parts[1]).suffix.lower() not in VIDEO_EXT else Path(parts[1]).stem
            if Path(parts[1]).suffix.lower() in VIDEO_EXT and len(parts) == 2:
                movie_id = Path(parts[1]).stem
            else:
                movie_id = parts[1]
            return redirect(f"/watch/movie/{movie_id}", code=301)
        abort(404)

    # /watch/serials/Peaky Blinders/S1E1.mp4
    if parts[0] == "serials" and len(parts) >= 3:
        show_id = parts[1]
        filename = parts[-1]
        stem = Path(filename).stem
        match = re.search(r"[Ss](\d+)[Ee](\d+)", stem)
        ep_key = f"S{int(match.group(1)):02d}E{int(match.group(2)):02d}" if match else stem
        return redirect(f"/watch/serial/{show_id}/{ep_key}", code=301)

    abort(404)


@app.route("/watch/serial/<path:show_id>/<ep_key>")
def watch_serial(show_id, ep_key):
    """Чистый URL: /watch/serial/Peaky Blinders/S01E01"""
    shows = scan_serials()
    show = next((s for s in shows if s["id"] == show_id), None)
    if not show:
        abort(404)

    cur_ep = next((e for e in show["episodes"] if e["key"] == ep_key or e["title"] == ep_key), None)
    if not cur_ep:
        abort(404)

    prev_ep, next_ep = find_episode_neighbors(show, cur_ep["path"])
    next_episode = None
    prev_episode = None
    if next_ep:
        next_episode = {"url": next_ep["watch_url"], "title": next_ep["title"]}
    if prev_ep:
        prev_episode = {"url": prev_ep["watch_url"], "title": prev_ep["title"]}

    return _render_player(
        title=f"{show['title']} — {cur_ep['title']}",
        media_path=cur_ep["path"],
        stream_url=f"/stream/{cur_ep['path']}",
        back_url=f"/serial/{show_id}",
        poster=show.get("poster"),
        show_title=show["title"],
        episode_label=cur_ep["title"],
        next_episode=next_episode,
        prev_episode=prev_episode,
        storage_key=f"serial:{show_id}:{cur_ep['key']}",
    )


@app.route("/serial/<show_id>")
def serial_page(show_id):
    serials = scan_serials()
    show = next((s for s in serials if s["id"] == show_id), None)
    if not show:
        abort(404)
    return render_template("serial.html", show=show, site_name="LUKFLIXPRO")


@app.route("/admin")
def admin():
    content = get_all_content()
    return render_template("admin.html",
                           serials=content["serials"],
                           movies=content["movies"],
                           folders=list_folders(),
                           site_name="LUKFLIXPRO")


# ─── API ──────────────────────────────────────────────────────────────────────

@app.route("/api/content")
def api_content():
    return jsonify(get_all_content())


@app.route("/api/scan", methods=["POST"])
def api_scan():
    return jsonify(get_all_content())


def prepare_category(folder, kind):
    """Mantém a classificação de cada série, inclusive nos próximos episódios."""
    if folder.exists() and kind != "movie":
        current = "fruits" if (folder / ".frutas").exists() else (
            "mini" if (folder / ".minidrama").exists() else "serial")
        if current != kind:
            return False
    folder.mkdir(parents=True, exist_ok=True)
    if kind == "mini":
        (folder / ".minidrama").touch()
    elif kind == "fruits":
        (folder / ".frutas").touch()
    return True


@app.route("/api/create_folder", methods=["POST"])
def api_create_folder():
    data = request.get_json(force=True)
    kind = data.get("kind")
    name = data.get("name", "").strip()

    if not name or kind not in ("serial", "movie", "mini", "fruits"):
        return jsonify({"ok": False, "error": "Dados inválidos"}), 400

    safe = re.sub(r'[<>:"/\\|?*]', "", name).strip()
    if not safe:
        return jsonify({"ok": False, "error": "Nome inválido"}), 400

    if safe in ("", ".", ".."):
        return jsonify({"ok": False, "error": "Nome inválido"}), 400
    target = (SERIALS_DIR if kind in ("serial", "mini", "fruits") else MOVIES_DIR) / safe
    try:
        if not prepare_category(target, kind):
            return jsonify({"ok": False, "error": "Já existe uma série com este título em outra categoria."}), 409
        return jsonify({"ok": True, "path": str(target.relative_to(BASE_DIR))})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


def poster_url(f):
    """O ?v= faz o navegador buscar a capa nova quando ela muda."""
    return f"/media/{f.relative_to(MEDIA_DIR).as_posix()}?v={int(f.stat().st_mtime)}"


def release_date(folder):
    """Data de lançamento em dd/mm/aaaa, ou texto vazio."""
    try:
        return date.fromisoformat((folder / ".lancamento").read_text().strip()).strftime("%d/%m/%Y")
    except (OSError, ValueError):
        return ""


def save_date(folder, value):
    try:
        (folder / ".lancamento").write_text(date.fromisoformat(value).isoformat())
        return True
    except ValueError:
        return False


def list_folders():
    return [{"path": f"{base.name}/{d.name}", "name": d.name, "date": release_date(d), "files": sum(f.suffix.lower() in VIDEO_EXT for f in d.iterdir())}
            for base in (SERIALS_DIR, MOVIES_DIR) for d in sorted(base.iterdir()) if d.is_dir()]


@app.route("/api/date", methods=["POST"])
def api_date():
    data = request.get_json(force=True)
    folder = (MEDIA_DIR / data.get("folder", "")).resolve()
    if folder.parent not in (SERIALS_DIR.resolve(), MOVIES_DIR.resolve()) or not folder.is_dir():
        return jsonify({"ok": False, "error": "Título não encontrado"}), 404
    if not save_date(folder, data.get("date", "")):
        return jsonify({"ok": False, "error": "Data inválida"}), 400
    return jsonify({"ok": True})


def save_poster(folder, file):
    ext = Path(file.filename).suffix.lower()
    for old in folder.iterdir():
        if old.stem.lower() == "poster" and old.suffix.lower() in IMAGE_EXT:
            old.unlink()
    file.save(folder / f"poster{ext}")


def valid_image(file):
    return Path(file.filename).suffix.lower() in IMAGE_EXT


@app.after_request
def browser_cache(response):
    path = request.path
    if response.status_code == 200 and (path.startswith("/static/") or (path.startswith("/media/") and Path(path).suffix.lower() in IMAGE_EXT)):
        response.headers["Cache-Control"] = "public, max-age=3600"
    return response


@app.route("/api/poster", methods=["POST"])
def api_poster():
    file = request.files.get("poster")
    folder = (MEDIA_DIR / request.form.get("folder", "")).resolve()
    if folder.parent not in (SERIALS_DIR.resolve(), MOVIES_DIR.resolve()) or not folder.is_dir():
        return jsonify({"ok": False, "error": "Título não encontrado"}), 404
    if not file or not valid_image(file):
        return jsonify({"ok": False, "error": "A capa precisa ser JPG, PNG ou WEBP"}), 400
    save_poster(folder, file)
    return jsonify({"ok": True})


@app.route("/api/upload", methods=["POST"])
def api_upload():
    kind = request.form.get("kind")
    name = request.form.get("name", "").strip()
    file = request.files.get("file")

    if not file or not name or kind not in ("serial", "movie", "mini", "fruits"):
        return jsonify({"ok": False, "error": "Tipo, título e arquivo são obrigatórios"}), 400

    safe_name = re.sub(r'[<>:"/\\|?*]', "", name).strip()
    if not safe_name or safe_name in (".", ".."):
        return jsonify({"ok": False, "error": "Nome inválido"}), 400

    folder = (SERIALS_DIR if kind in ("serial", "mini", "fruits") else MOVIES_DIR) / safe_name

    filename = secure_filename(file.filename)
    if not filename:
        return jsonify({"ok": False, "error": "Nome de arquivo vazio"}), 400

    if Path(filename).suffix.lower() not in VIDEO_EXT:
        return jsonify({"ok": False, "error": "Formato de vídeo inválido"}), 400
    poster = request.files.get("poster")
    if poster and poster.filename and not valid_image(poster):
        return jsonify({"ok": False, "error": "A capa precisa ser JPG, PNG ou WEBP"}), 400
    if not prepare_category(folder, kind):
        return jsonify({"ok": False, "error": "Já existe uma série com este título em outra categoria."}), 409
    if poster and poster.filename:
        save_poster(folder, poster)
    save_date(folder, request.form.get("date", ""))
    dest = folder / filename
    file.save(dest)

    return jsonify({
        "ok": True,
        "path": str(dest.relative_to(MEDIA_DIR)).replace("\\", "/"),
        "size_mb": round(dest.stat().st_size / (1024 * 1024), 1)
    })


@app.route("/api/delete", methods=["POST"])
def api_delete():
    data = request.get_json(force=True)
    path = data.get("path", "").strip()
    if not path or ".." in path:
        return jsonify({"ok": False, "error": "Caminho inválido"}), 400

    full = MEDIA_DIR / path
    if not full.exists() or not full.resolve().is_relative_to(MEDIA_DIR.resolve()) or full.resolve() == MEDIA_DIR.resolve():
        return jsonify({"ok": False, "error": "Arquivo não encontrado"}), 404

    try:
        if full.is_file():
            full.unlink()
        else:
            import shutil
            shutil.rmtree(full)
        return jsonify({"ok": True})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


# ─── Стриминг видео (с поддержкой Range) ──────────────────────────────────────

@app.route("/stream/<path:media_path>")
def stream(media_path):
    full = (MEDIA_DIR / media_path).resolve()
    if not str(full).startswith(str(MEDIA_DIR.resolve())) or not full.is_file():
        abort(404)

    file_size = full.stat().st_size
    range_header = request.headers.get("Range", None)

    mime, _ = mimetypes.guess_type(str(full))
    if not mime:
        mime = "video/mp4"

    if not range_header:
        def generate():
            with open(full, "rb") as f:
                while chunk := f.read(1024 * 1024):
                    yield chunk
        return Response(generate(),
                        mimetype=mime,
                        headers={
                            "Content-Length": str(file_size),
                            "Accept-Ranges": "bytes",
                        })

    match = re.search(r"bytes=(\d+)-(\d*)", range_header)
    if not match:
        abort(400)

    start = int(match.group(1))
    end = int(match.group(2)) if match.group(2) else file_size - 1
    end = min(end, file_size - 1)
    length = end - start + 1

    def generate_range():
        with open(full, "rb") as f:
            f.seek(start)
            remaining = length
            while remaining > 0:
                chunk = f.read(min(1024 * 1024, remaining))
                if not chunk:
                    break
                remaining -= len(chunk)
                yield chunk

    return Response(
        generate_range(),
        status=206,
        mimetype=mime,
        headers={
            "Content-Range": f"bytes {start}-{end}/{file_size}",
            "Accept-Ranges": "bytes",
            "Content-Length": str(length),
        },
    )


@app.route("/media/<path:filepath>")
def serve_media_file(filepath):
    return send_from_directory(MEDIA_DIR, filepath)


# ─── Запуск ───────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("=" * 60)
    print("  LUKFLIXPRO — local streaming")
    print("=" * 60)
    print(f"  Media folder : {MEDIA_DIR}")
    print(f"  Series       : {SERIALS_DIR}")
    print(f"  Movies       : {MOVIES_DIR}")
    print()
    print("  Open in browser : http://127.0.0.1:5000")
    print("  Admin panel     : http://127.0.0.1:5000/admin")
    print("=" * 60)
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "5000")), debug=False, threaded=True)
