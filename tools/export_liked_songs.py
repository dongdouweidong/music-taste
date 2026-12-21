#!/usr/bin/env python3
"""Export the NetEase Cloud Music "我喜欢的音乐" playlist from the local webdb.dat.

Usage:
    python export_liked_songs.py --db <path-to-webdb.dat> --out liked_songs.json

The NetEase desktop client keeps the database locked, so this script copies it to a
temporary file before reading. It does not modify the original database.
"""
import argparse
import json
import os
import shutil
import sqlite3
import sys
import tempfile


def read_json(raw):
    if raw is None:
        return None
    if isinstance(raw, bytes):
        raw = raw.decode("utf-8", errors="replace")
    try:
        return json.loads(raw)
    except Exception:
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", required=True, help="path to Library/webdb.dat")
    ap.add_argument("--out", default="liked_songs.json")
    ap.add_argument("--keep-copy", action="store_true")
    args = ap.parse_args()

    if not os.path.exists(args.db):
        sys.exit("找不到数据库：%s" % args.db)

    tmp = os.path.join(tempfile.gettempdir(), "netease_webdb_copy.dat")
    try:
        shutil.copyfile(args.db, tmp)
    except PermissionError:
        sys.exit("数据库被占用，无法读取。请先完全退出网易云音乐，再运行本脚本。")

    try:
        con = sqlite3.connect(tmp)
        cur = con.cursor()

        # 1) find the liked playlist (specialType == 5) that actually has track ids
        candidates = []
        for pid, raw in cur.execute("select pid, playlist from web_playlist"):
            d = read_json(raw)
            if not d:
                continue
            if d.get("specialType") == 5 or d.get("name") == "我喜欢的音乐":
                candidates.append((str(pid), d))

        track_ids = []
        for pid, d in candidates:
            row = cur.execute("select jsonStr from playlistTrackIds where id=?", (pid,)).fetchone()
            if row and row[0]:
                obj = read_json(row[0])
                if obj and obj.get("trackIds"):
                    track_ids = [str(x.get("id")) for x in obj["trackIds"] if x.get("id")]
                    break
        if not track_ids:
            # fallback: the first playlistTrackIds row that looks like a liked playlist
            for pid, in cur.execute("select id from playlistTrackIds"):
                row = cur.execute("select jsonStr from playlistTrackIds where id=?", (pid,)).fetchone()
                obj = read_json(row[0]) if row else None
                if obj and obj.get("trackIds"):
                    track_ids = [str(x.get("id")) for x in obj["trackIds"] if x.get("id")]
                    break
        if not track_ids:
            sys.exit("没有找到「我喜欢的音乐」歌单的曲目列表。")

        # 2) metadata from web_track, fallback to dbTrack
        meta = {}
        try:
            for tid, track in cur.execute("select tid, track from web_track"):
                d = read_json(track)
                if d:
                    meta[str(tid)] = d
        except Exception:
            pass
        try:
            for tid, raw in cur.execute("select id, jsonStr from dbTrack"):
                d = read_json(raw)
                if d and str(tid) not in meta:
                    meta[str(tid)] = d
        except Exception:
            pass

        out = []
        for tid in track_ids:
            d = meta.get(tid) or {}
            artists = []
            for a in (d.get("artists") or []):
                if isinstance(a, dict) and a.get("name"):
                    artists.append(a["name"])
            album = d.get("album") if isinstance(d.get("album"), dict) else {}
            out.append({
                "id": tid,
                "name": d.get("name") or d.get("trackName") or "",
                "artists": artists,
                "album": album.get("name") or "",
            })

        with open(args.out, "w", encoding="utf-8") as fh:
            json.dump(out, fh, ensure_ascii=False, indent=1)
        print("exported", len(out), "songs ->", args.out)
    finally:
        try:
            con.close()
        except Exception:
            pass
        if not args.keep_copy:
            try:
                os.remove(tmp)
            except OSError:
                pass


if __name__ == "__main__":
    main()
