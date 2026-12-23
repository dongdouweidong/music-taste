#!/usr/bin/env python3
"""Read only the local NetEase liked-playlist metadata; no network access.

Requires Python 3 (standard library only). A private temporary copy is removed
when the process exits. The original database is never modified.
"""
import argparse
import json
from pathlib import Path
import shutil
import sqlite3
import tempfile
import sys
import os
import stat


def local_path(value):
    """Validate before any path probe. On Windows accept only local disk paths.
    Reject reparse points in every existing ancestor before descending through it.
    Paths must be ordinary local files/directories, not UNC, devices or ADS.
    """
    raw = Path(value)
    if ".." in raw.parts:
        raise ValueError("Parent-traversal paths are not supported.")
    if os.name == "nt":
        import ctypes
        text = str(raw)
        if text.startswith(("\\\\", "//")) or (raw.drive and not raw.is_absolute()):
            raise ValueError("UNC/device or drive-relative paths are not supported.")
        if any(":" in part for part in raw.parts[1:] if part != raw.anchor):
            raise ValueError("Alternate data streams are not supported.")
    absolute = raw.absolute()
    if os.name == "nt":
        drive = absolute.drive
        if len(drive) != 2 or drive[1] != ":" or not drive[0].isalpha():
            raise ValueError("Only ordinary Windows drive-letter paths are supported.")
        if any(":" in part or Path(part).is_reserved() or part.endswith((".", " ")) for part in absolute.parts[1:]):
            raise ValueError("Device names, alternate streams or trailing dots/spaces are not supported.")
        # DRIVE_REMOVABLE=2, DRIVE_FIXED=3. Reject remote/unknown/CD/RAM mappings.
        if ctypes.windll.kernel32.GetDriveTypeW(absolute.anchor) not in (2, 3):
            raise ValueError("Selected path is not on a local fixed/removable disk.")
    for part in [*reversed(absolute.parents), absolute]:
        try:
            info = os.lstat(part)
        except FileNotFoundError:
            continue
        if stat.S_ISLNK(info.st_mode) or getattr(info, "st_file_attributes", 0) & 0x400:
            raise ValueError("Symbolic-link/junction/reparse paths are not supported.")
    resolved = absolute.resolve(strict=False)
    if resolved != absolute:
        raise ValueError("Path resolution changed the selected location.")
    return resolved


def local_temp_root():
    # Avoid auto-probing a redirected Windows TEMP/TMP directory.
    candidate = Path(os.environ["LOCALAPPDATA"]) / "Temp" if os.name == "nt" else Path(tempfile.gettempdir())
    return local_path(candidate)


def decode(raw):
    if raw is None:
        return None
    if isinstance(raw, bytes):
        raw = raw.decode("utf-8", "replace")
    try:
        value = json.loads(raw)
        return value if isinstance(value, dict) else None
    except (TypeError, ValueError):
        return None


def read_liked(con):
    cur = con.cursor()
    candidates = []
    for pid, raw in cur.execute("select pid, playlist from web_playlist"):
        d = decode(raw)
        if d and (d.get("specialType") == 5 or d.get("name") == "我喜欢的音乐"):
            candidates.append((str(pid), d.get("specialType") == 5))
    # Resolve identity first across both explicit indicators. A differently
    # marked, empty or uncached second candidate is still ambiguous. Never assume
    # a specialType match belongs to the user's intended account.
    preferred = list(dict.fromkeys(pid for pid, _ in candidates))
    if len(preferred) != 1:
        raise ValueError("Liked playlist not found or ambiguous; do not substitute another playlist.")
    pid = preferred[0]
    row = cur.execute("select jsonStr from playlistTrackIds where id=?", (pid,)).fetchone()
    obj = decode(row[0]) if row else None
    tids = [str(x["id"]) for x in obj["trackIds"] if isinstance(x, dict) and x.get("id") is not None] if obj and isinstance(obj.get("trackIds"), list) else []
    if not tids:
        raise ValueError("Liked playlist has no cached track ids; open the authorized playlist in the client first.")
    metadata = {}
    # Only fetch rows matching the explicitly selected liked-playlist song ids.
    for table, id_col, json_col in (("web_track", "tid", "track"), ("dbTrack", "id", "jsonStr")):
        for offset in range(0, len(tids), 300):
            subset = tids[offset:offset+300]
            marks = ",".join("?" for _ in subset)
            try:
                rows = cur.execute(f"select {id_col}, {json_col} from {table} where {id_col} in ({marks})", subset)
                for tid, raw in rows:
                    d = decode(raw)
                    if d and str(tid) not in metadata:
                        metadata[str(tid)] = d
            except sqlite3.DatabaseError:
                # This client may not have the optional fallback table.
                break
    output = []
    for tid in tids:
        d = metadata.get(tid, {})
        name = d.get("name") or d.get("trackName")
        if not isinstance(name, str) or not name.strip():
            continue
        artists = [a["name"] for a in d.get("artists", []) if isinstance(a, dict) and isinstance(a.get("name"), str) and a["name"].strip()] if isinstance(d.get("artists"), list) else []
        album = d.get("album") if isinstance(d.get("album"), dict) else {}
        song = {"id": tid, "name": name, "artists": artists,
                "album": album.get("name") if isinstance(album.get("name"), str) else ""}
        # Preserve only an explicit positive catalog ID from the selected song metadata.
        # Album titles are not identities: distinct albums can share a title.
        aid = album.get("id")
        if type(aid) is int and aid > 0:
            song["albumId"] = str(aid)
        elif isinstance(aid, str) and aid.isascii() and aid.isdecimal() and aid[0] != "0":
            song["albumId"] = aid
        output.append(song)
    if not output:
        raise ValueError("No valid song metadata; do not fabricate or substitute data.")
    return output, len(tids) - len(output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", required=True, help="Path to your own Library/webdb.dat")
    parser.add_argument("--out", default="liked_songs.json", help="Local output file")
    parser.add_argument("--overwrite", action="store_true", help="Explicitly replace an existing output")
    args = parser.parse_args()
    try:
        source, target = local_path(args.db), local_path(args.out)
    except (OSError, ValueError) as exc:
        sys.exit(str(exc))
    if source.exists() and source.stat().st_nlink != 1:
        sys.exit('Hard-linked input is not supported.')
    if target.exists() and target.stat().st_nlink != 1:
        sys.exit('Hard-linked output is not supported.')
    if not source.is_file():
        sys.exit("Database not found.")
    if source == target:
        sys.exit("Output must differ from the source database.")
    if target.exists() and not args.overwrite:
        sys.exit("Output already exists; choose another path or explicitly pass --overwrite.")
    try:
        with tempfile.TemporaryDirectory(prefix="music-profile-", dir=local_temp_root()) as tmp:
            copy = Path(tmp) / "webdb-copy.dat"
            shutil.copyfile(source, copy)
            # Read only the copy. Close before temporary directory cleanup on Windows.
            con = sqlite3.connect(copy.as_uri() + "?mode=ro", uri=True)
            con.execute("PRAGMA query_only=ON")
            try:
                rows, missing = read_liked(con)
            finally:
                con.close()
        with target.open("w" if args.overwrite else "x", encoding="utf-8") as fh:
            json.dump(rows, fh, ensure_ascii=False, indent=1)
        print(f"Exported {len(rows)} songs; skipped {missing} without valid titles.")
        print(f"Local file: {target}")
    except (OSError, ValueError, sqlite3.DatabaseError) as exc:
        sys.exit(f"Could not export the liked playlist: {exc}")


if __name__ == "__main__":
    main()


