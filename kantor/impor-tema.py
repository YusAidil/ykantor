"""Inspect bounded theme ZIPs; imported code and documents are never executed."""
import hashlib
import json
import re
import stat
import struct
import sys
import unicodedata
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET

LIMIT = 64 * 1024 * 1024
MAX_FILES = 200
MAX_DOC = 2 * 1024 * 1024
ID = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}\Z")
TEXT_EXT = {
    ".md", ".mdx", ".txt", ".prompt", ".json", ".py", ".js", ".mjs",
    ".cjs", ".ts", ".tsx", ".jsx", ".css", ".html", ".xml", ".yaml",
    ".yml", ".toml", ".ini", ".csv", ".srt", ".vtt", ".sh", ".bash",
    ".bat", ".cmd", ".ps1", ".sql",
}
ROOT_DIRS = {
    "core", "assets", "asset", "media", "audio", "video", "images", "fonts",
    "rules", "aturan", "references", "examples", "contoh", "templates",
    "template", "components", "preview",
}
SENSITIVE_PARTS = {
    ".git", ".svn", "node_modules", "__pycache__", ".venv", "venv",
    ".ssh", "credentials", "secrets",
}
SVG_TAGS = set("svg g path rect circle ellipse polygon polyline line title desc".split())
SVG_ATTR = set("xmlns viewBox width height x y rx ry cx cy r x1 x2 y1 y2 d points fill stroke stroke-width opacity transform fill-rule".split())


def media_type(name, data):
    ext = Path(name).suffix.lower()
    if ext == ".svg":
        source = data.decode("utf8")
        if "<!" in source or "<?" in source:
            return None
        root = ET.fromstring(source)
        if root.tag.split("}")[-1] != "svg":
            return None
        for el in root.iter():
            if el.tag.removeprefix("{http://www.w3.org/2000/svg}") not in SVG_TAGS:
                return None
            for key, val in el.attrib.items():
                if any(c in val for c in ["\\", ":", ";", "/"]) or "url" in val.lower():
                    return None
                if key not in SVG_ATTR or re.search(r"url|[\\:;#]\s*[/]|[()]", val, re.I) and key != "transform":
                    return None
        return "gambar"
    signatures = {
        ".png": ("gambar", data.startswith(b"\x89PNG\r\n\x1a\n")),
        ".jpg": ("gambar", data.startswith(b"\xff\xd8\xff")),
        ".jpeg": ("gambar", data.startswith(b"\xff\xd8\xff")),
        ".gif": ("gambar", data.startswith((b"GIF87a", b"GIF89a"))),
        ".webp": ("gambar", data.startswith(b"RIFF") and data[8:12] == b"WEBP"),
        ".wav": ("audio", data.startswith(b"RIFF") and data[8:12] == b"WAVE"),
        ".mp3": ("audio", data.startswith(b"ID3") or data[:2] in (b"\xff\xfb", b"\xff\xf3", b"\xff\xf2")),
        ".ogg": ("audio", data.startswith(b"OggS")),
        ".flac": ("audio", data.startswith(b"fLaC")),
        ".m4a": ("audio", len(data) >= 12 and data[4:8] == b"ftyp"),
        ".woff": ("font", data.startswith(b"wOFF")),
        ".woff2": ("font", data.startswith(b"wOF2")),
        ".ttf": ("font", data.startswith(b"\0\1\0\0")),
        ".otf": ("font", data.startswith(b"OTTO")),
        ".mp4": ("binary", len(data) >= 12 and data[4:8] == b"ftyp"),
        ".webm": ("binary", data.startswith(b"\x1aE\xdf\xa3")),
        ".pdf": ("binary", data.startswith(b"%PDF-")),
    }
    kind, valid = signatures.get(ext, (None, False))
    if not valid:
        return None
    if ext == ".png" and (data[12:16] != b"IHDR" or b"IEND" not in data[-16:]):
        return None
    if ext in (".jpg", ".jpeg") and not data.endswith(b"\xff\xd9"):
        return None
    if ext == ".wav" and (b"fmt " not in data or b"data" not in data or len(data) < 44):
        return None
    if ext == ".mp3" and not re.search(b"\xff[\xe0-\xff]", data):
        return None
    if kind == "font":
        if len(data) < 44:
            return None
        if ext in (".woff", ".woff2"):
            if struct.unpack(">I", data[8:12])[0] != len(data):
                return None
        else:
            count = struct.unpack(">H", data[4:6])[0]
            if not count or 12 + count * 16 > len(data):
                return None
            for index in range(count):
                offset, size = struct.unpack_from(">II", data, 20 + index * 16)
                if offset + size > len(data):
                    return None
    return kind


def sensitive(name):
    parts = [part.casefold() for part in name.split("/")]
    base = parts[-1]
    suffix = Path(base).suffix
    return (
        any(part in SENSITIVE_PARTS or part.startswith(".env") for part in parts)
        or base.startswith(".env")
        or base in {"id_rsa", "id_ed25519", "credentials.json", "secrets.json"}
        or suffix in {".pem", ".p12", ".pfx", ".key", ".keystore"}
    )


def text_category(name):
    parts = [part.casefold() for part in name.split("/")]
    base = parts[-1]
    if base in {"skill.md", "panduan-ai.md"}:
        return "skill"
    if base in {"prompt.txt", "prompt.md"}:
        return "prompt"
    if any(part in {"aturan", "rules", "references", "reference"} for part in parts[:-1]):
        return "aturan"
    if any(part in {"contoh", "examples", "example"} for part in parts[:-1]):
        return "contoh"
    if any(part in {"template", "templates"} for part in parts[:-1]) or base == "editsaya.tsx":
        return "template"
    if any(part in {"components", "component"} for part in parts[:-1]):
        return "komponen"
    return "dokumen"


def safe_member_name(name):
    if (not name or len(name) > 240 or name.startswith("/") or
            re.search(r"[\\:\x00-\x1f]", name) or
            any(part in ("", ".", "..") for part in name.split("/"))):
        return False
    return True


def choose_root(raw_names):
    manifests = [name for name in raw_names if name.casefold().endswith("theme.json")]
    if len(manifests) > 1:
        raise ValueError("ZIP berisi lebih dari satu theme.json; sisakan satu manifest tema.")
    files = [name for name in raw_names if name]
    if not files:
        return "", None
    first = {name.split("/", 1)[0].casefold() for name in files}
    if len(first) != 1:
        return "", manifests[0] if manifests else None
    component = files[0].split("/", 1)[0]
    if component.casefold() in ROOT_DIRS:
        return "", manifests[0] if manifests else None
    prefix = component + "/"
    if not all(name.startswith(prefix) for name in files):
        return "", manifests[0] if manifests else None
    # A single non-content folder around the package is a ZIP wrapper.
    return prefix, (manifests[0] if manifests else None)


def inspect(archive, stage):
    accepted, rejected = [], []
    with zipfile.ZipFile(archive) as z:
        items = z.infolist()
        if len(items) > MAX_FILES or sum(item.file_size for item in items) > LIMIT:
            raise ValueError("ZIP melebihi 200 entri atau 64 MiB setelah dibuka.")
        raw_files, seen = {}, set()
        for item in items:
            raw = item.filename.rstrip("/")
            key = unicodedata.normalize("NFC", raw).casefold()
            mode = (item.external_attr >> 16) & 0xFFFF
            if (not safe_member_name(raw) or key in seen or stat.S_ISLNK(mode) or
                    item.flag_bits & 1 or (item.compress_size == 0 and item.file_size > 0)):
                raise ValueError("ZIP berisi jalur, tautan, atau berkas terlarang.")
            seen.add(key)
            if not item.is_dir():
                raw_files[raw] = item
        prefix, manifest_raw = choose_root(list(raw_files))
        files = {}
        for raw, item in raw_files.items():
            name = raw[len(prefix):] if prefix and raw.startswith(prefix) else raw
            if not name or name in files:
                raise ValueError("Nama berkas bertabrakan setelah melepas folder pembungkus ZIP.")
            files[name] = (raw, item)
        manifest_name = None
        if manifest_raw:
            manifest_name = manifest_raw[len(prefix):] if prefix and manifest_raw.startswith(prefix) else manifest_raw
        if manifest_name and manifest_name not in files:
            raise ValueError("theme.json tidak ditemukan pada struktur ZIP.")
        if manifest_name and files[manifest_name][1].file_size > 262144:
            raise ValueError("Manifest melebihi 256 KiB.")

        def no_constant(_value):
            raise ValueError("Angka manifest tidak sah.")

        manifest = None
        if manifest_name:
            try:
                manifest = json.loads(z.read(files[manifest_name][0]), parse_constant=no_constant)
            except (json.JSONDecodeError, UnicodeDecodeError) as exc:
                raise ValueError("theme.json bukan JSON UTF-8 yang valid.") from exc
            if not isinstance(manifest, dict):
                raise ValueError("Manifest tema harus berupa objek JSON.")

        # Allow V2.2/V2.4 manifests (schema 1/2 and their explicit version labels).
        schema = (manifest or {}).get("schema", 1)
        if isinstance(schema, str):
            schema = schema.strip().casefold()
            if schema in ("2.2", "v2.2", "2.4", "v2.4"):
                schema = 1 if "2.2" in schema else 2
        if schema not in (1, 2):
            raise ValueError("Format theme.json tidak didukung (gunakan schema V2.2 atau V2.4).")
        raw_assets = (manifest or {}).get("aset", (manifest or {}).get("assets", []))
        if not isinstance(raw_assets, list) or len(raw_assets) > MAX_FILES:
            raise ValueError("Daftar aset pada theme.json tidak sah.")
        name = (manifest or {}).get("nama", (manifest or {}).get("name", ""))
        if name and (not isinstance(name, str) or len(name) > 100):
            raise ValueError("Nama tema tidak sah.")
        style = (manifest or {}).get("gaya", (manifest or {}).get("style", {}))
        if not isinstance(style, dict) or len(json.dumps(style, ensure_ascii=False)) > 8192:
            raise ValueError("Gaya tema tidak sah atau terlalu besar.")
        theme_id = (manifest or {}).get("id", "")
        version = (manifest or {}).get("versi", (manifest or {}).get("version", "1"))
        if manifest and (not isinstance(theme_id, str) or not ID.fullmatch(theme_id)):
            raise ValueError("ID tema tidak sah.")
        if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}", str(version)):
            raise ValueError("Versi tema tidak sah.")

        assets, documents, used, ids = [], [], set(), set()
        content_by_name = {}
        for logical, entry in enumerate(raw_assets):
            if not isinstance(entry, dict):
                raise ValueError("Data aset pada theme.json tidak sah.")
            location = entry.get("lokasi", entry.get("location", ""))
            asset_id = entry.get("id", "")
            if not isinstance(location, str) or not safe_member_name(location) or not isinstance(asset_id, str) or not ID.fullmatch(asset_id):
                raise ValueError("ID atau lokasi aset pada theme.json tidak sah.")
            match = location if location in files else None
            if match is None and prefix and location.startswith(prefix):
                match = location[len(prefix):]
            if match is None and prefix and (prefix + location) in raw_files:
                match = location
            if match is None:
                rejected.append({"lokasi": location, "alasan": "Aset tercantum di manifest tetapi file-nya tidak ada."})
                continue
            if sensitive(match):
                rejected.append({"lokasi": match, "alasan": "File kredensial atau folder privat tidak disertakan."})
                used.add(match)
                continue
            if match in used or asset_id in ids:
                raise ValueError("ID atau lokasi aset ganda pada theme.json.")
            used.add(match)
            ids.add(asset_id)
            raw, _item = files[match]
            data = z.read(raw)
            try:
                kind = media_type(match, data)
            except (ET.ParseError, UnicodeError):
                kind = None
            declared = entry.get("tipe", entry.get("type", kind))
            if declared is not None and not isinstance(declared, str):
                rejected.append({"lokasi": match, "alasan": "Tipe aset pada manifest bukan teks."})
                continue
            aliases = {"image": "gambar", "picture": "gambar", "sound": "audio"}
            declared = aliases.get(declared, declared) if declared is not None else None
            if kind not in {"audio", "gambar", "font"} or declared not in {kind, None}:
                rejected.append({"lokasi": match, "alasan": "Format aset tidak didukung atau tidak cocok dengan manifest."})
                continue
            digest = hashlib.sha256(data).hexdigest()
            target = Path(stage) / digest
            if not target.exists():
                target.write_bytes(data)
            license_name = entry.get("lisensi", entry.get("license", "Belum diketahui"))
            credit = entry.get("kredit", entry.get("credit", ""))
            tags = entry.get("tag", [])
            if (not isinstance(license_name, str) or len(license_name) > 200 or
                    not isinstance(credit, str) or len(credit) > 500 or
                    not isinstance(tags, list) or len(tags) > 40 or
                    not all(isinstance(tag, str) and len(tag) <= 80 for tag in tags)):
                rejected.append({"lokasi": match, "alasan": "Metadata lisensi/kredit/tag tidak valid."})
                continue
            assets.append({
                "id": asset_id, "nama": Path(match).name, "tipe": kind,
                "hash": digest, "ukuran": len(data), "lokasi": match,
                "lisensi": license_name, "kredit": credit, "tag": tags,
            })
            content_by_name[match] = ("aset", kind)
            accepted.append({"lokasi": match, "jenis": "aset " + kind})

        for location, (raw, item) in sorted(files.items()):
            if location == manifest_name or location in used or location in content_by_name:
                continue
            if sensitive(location):
                rejected.append({"lokasi": location, "alasan": "File kredensial atau folder privat tidak disertakan."})
                continue
            data = z.read(raw)
            kind = None
            try:
                kind = media_type(location, data)
            except (ET.ParseError, UnicodeError):
                pass
            preview_media = location.casefold().startswith("preview/") and kind is not None
            if kind in {"audio", "gambar", "font"} and not preview_media:
                digest = hashlib.sha256(data).hexdigest();
                target = Path(stage) / digest
                if not target.exists():
                    target.write_bytes(data)
                asset_id = "asset-" + digest[:16]
                suffix = 1
                while asset_id in ids:
                    suffix += 1
                    asset_id = "asset-" + digest[:12] + "-" + str(suffix)
                ids.add(asset_id)
                assets.append({"id": asset_id, "nama": Path(location).name, "tipe": kind,
                               "hash": digest, "ukuran": len(data), "lokasi": location,
                               "lisensi": "Belum diketahui", "kredit": "", "tag": []})
                accepted.append({"lokasi": location, "jenis": "aset " + kind})
                continue
            binary = kind == "binary" or preview_media
            if binary and item.file_size > 8 * 1024 * 1024:
                rejected.append({"lokasi": location, "alasan": "Media biner referensi melebihi batas 8 MiB; gunakan aset gambar/audio yang didukung."})
                continue
            if not binary:
                if item.file_size > MAX_DOC:
                    rejected.append({"lokasi": location, "alasan": "Dokumen referensi melebihi batas 2 MiB."})
                    continue
                if Path(location).suffix.lower() not in TEXT_EXT:
                    rejected.append({"lokasi": location, "alasan": "Jenis file tidak dikenal sebagai dokumen, kode pasif, atau media aman."})
                    continue
                try:
                    text = data.decode("utf8")
                except UnicodeDecodeError:
                    rejected.append({"lokasi": location, "alasan": "Dokumen bukan teks UTF-8 yang dapat dibaca."})
                    continue
                if "\0" in text:
                    rejected.append({"lokasi": location, "alasan": "Dokumen berisi byte nol dan tidak disimpan."})
                    continue
            digest = hashlib.sha256(data).hexdigest()
            target = Path(stage) / digest
            if not target.exists():
                target.write_bytes(data)
            category = "media referensi (opsional)" if binary else text_category(location)
            documents.append({"lokasi": location, "hash": digest, "binary": binary, "jenis": category,
                              "ukuran": len(data)})
            accepted.append({"lokasi": location, "jenis": category})

        if not assets and not documents and not manifest:
            raise ValueError("ZIP tidak memuat dokumen skill atau aset yang dapat digunakan.")
        all_names = sorted(files)
        digest_builder = hashlib.sha256()
        for location in all_names:
            digest_builder.update(location.encode("utf8"))
            digest_builder.update(hashlib.sha256(z.read(files[location][0])).digest())
        digest = digest_builder.hexdigest()[:12]
        if not name:
            skill_file = next((d for d in documents if d["jenis"] == "skill"), None)
            if skill_file:
                try:
                    first = (Path(stage) / skill_file["hash"]).read_text("utf8").splitlines()
                    name = next((line.lstrip("# ").strip() for line in first if line.startswith("#") and line.lstrip("# ").strip()), "")
                except (OSError, UnicodeDecodeError):
                    name = ""
            name = name or (Path(prefix.rstrip("/")).name if prefix else "") or "Skill editing " + digest
        if not theme_id:
            theme_id = ("skill-" if any(d["jenis"] == "skill" for d in documents) else "media-") + digest
        if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}", theme_id):
            raise ValueError("ID tema hasil deteksi tidak sah.")
        skill_paths = [d["lokasi"] for d in documents if d["jenis"] == "skill"]
        rules = [d["lokasi"] for d in documents if d["jenis"] == "aturan"]
        templates = [d["lokasi"] for d in documents if d["jenis"] == "template"]
        examples = [d["lokasi"] for d in documents if d["jenis"] == "contoh"]
        skill = {
            "terdeteksi": bool(skill_paths), "file": skill_paths, "aturan": bool(rules),
            "contoh": bool(examples), "template": bool(templates),
            "status": "lengkap" if skill_paths and rules and templates else "sebagian" if skill_paths else "tidak ada",
        }
        if manifest_name:
            accepted.append({"lokasi": manifest_name, "jenis": "manifest tema"})
        declared_modes = (manifest or {}).get("supportedModes")
        if declared_modes is None:
            supported_modes = []
            mode_compatibility = "unknown"
        else:
            if (not isinstance(declared_modes, list) or len(declared_modes) > 3 or
                    any(mode not in ("video", "motion", "animation") for mode in declared_modes) or
                    len(set(declared_modes)) != len(declared_modes)):
                raise ValueError("supportedModes harus berupa daftar unik video, motion, dan/atau animation.")
            supported_modes = declared_modes
            mode_compatibility = "declared"
        return {
            "schema": 2, "schemaAsli": schema, "id": theme_id,
            "nama": name[:100], "versi": str(version), "gaya": style,
            "aset": assets, "dokumen": documents,
            "kategori": (manifest or {}).get("kategori", "Skill editing" if skill_paths else "Umum"),
            "deskripsi": (manifest or {}).get("deskripsi", ""),
            "supportedModes": supported_modes, "modeCompatibility": mode_compatibility,
            "skill": skill, "jenisPaket": "tema-skill" if skill_paths and assets else "skill" if skill_paths else "aset",
            "berkas": {"diterima": accepted, "ditolak": rejected},
            "ditolak": rejected,
        }


if __name__ == "__main__":
    try:
        print(json.dumps(inspect(sys.argv[1], Path(sys.argv[2])), ensure_ascii=False))
    except Exception as exc:
        sys.exit("Impor gagal: " + str(exc))
