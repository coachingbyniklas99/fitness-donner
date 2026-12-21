#!/usr/bin/env python3
"""Vergleicht den Live-Code eines Cloudflare-Workers mit Dateien aus dem Repo.

Aufruf:
  live-pruefen.py vor   NAME DATEI [VORHER_DATEI]   Vor dem Deployment: Weicht Live von Git ab?
  live-pruefen.py nach  NAME DATEI                  Nach dem Deployment: Ist Live == Datei?

Braucht CLOUDFLARE_API_TOKEN und CLOUDFLARE_ACCOUNT_ID in der Umgebung.
Nur lesend: ruft den Quellcode ab, ändert nichts in Cloudflare.

Exit-Code 0 = in Ordnung, 1 = Abweichung, 2 = Abruf fehlgeschlagen.
"""
import hashlib
import os
import sys
import urllib.error
import urllib.request
from email import policy
from email.parser import BytesParser


def live_code(name: str) -> bytes:
    konto = os.environ["CLOUDFLARE_ACCOUNT_ID"]
    token = os.environ["CLOUDFLARE_API_TOKEN"]
    basis = os.environ.get("CLOUDFLARE_API_BASE", "https://api.cloudflare.com/client/v4")
    url = f"{basis}/accounts/{konto}/workers/scripts/{name}/content/v2"
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            ct = r.headers.get("content-type", "")
            body = r.read()
            einstieg = r.headers.get("cf-entrypoint", "worker.js")
    except urllib.error.HTTPError as e:
        print(f"Abruf von {name} fehlgeschlagen: HTTP {e.code} {e.reason}", file=sys.stderr)
        sys.exit(2)
    except Exception as e:  # noqa: BLE001
        print(f"Abruf von {name} fehlgeschlagen: {e}", file=sys.stderr)
        sys.exit(2)
    if ct.startswith("multipart/"):
        msg = BytesParser(policy=policy.default).parsebytes(
            b"Content-Type: " + ct.encode() + b"\r\nMIME-Version: 1.0\r\n\r\n" + body
        )
        for teil in msg.iter_parts():
            if teil.get_filename() == einstieg:
                return teil.get_payload(decode=True)
        print(f"Im Abruf von {name} fehlt der Teil {einstieg}.", file=sys.stderr)
        sys.exit(2)
    return body


def sha(daten: bytes) -> str:
    return hashlib.sha256(daten).hexdigest()


def main() -> int:
    if len(sys.argv) < 4 or sys.argv[1] not in ("vor", "nach"):
        print(__doc__)
        return 2
    modus, name, datei = sys.argv[1], sys.argv[2], sys.argv[3]
    vorher = sys.argv[4] if len(sys.argv) > 4 else None

    live = live_code(name)
    h_live = sha(live)
    h_datei = sha(open(datei, "rb").read())
    print(f"{name}: Live {h_live[:12]} ({len(live)} Bytes) | Repo-Datei {h_datei[:12]}")

    if modus == "nach":
        if h_live == h_datei:
            print("Live-Code entspricht der Datei im Repo.")
            return 0
        print("FEHLER: Live-Code weicht nach dem Deployment von der Repo-Datei ab.", file=sys.stderr)
        return 1

    # modus == "vor": Live darf der neuen oder der bisherigen Repo-Fassung entsprechen
    erlaubt = {h_datei: "neue Fassung im Repo"}
    if vorher and os.path.exists(vorher):
        h_vorher = sha(open(vorher, "rb").read())
        erlaubt[h_vorher] = "bisherige Fassung im Repo"
        print(f"Vorherige Repo-Fassung {h_vorher[:12]}")
    if h_live in erlaubt:
        print(f"In Ordnung: Live entspricht der {erlaubt[h_live]}.")
        return 0
    print(
        "ABBRUCH: Der Live-Code in Cloudflare entspricht weder der bisherigen noch der neuen Fassung im Repo.\n"
        "Jemand hat den Worker direkt in Cloudflare geändert (Dashboard oder andere Sitzung).\n"
        "Ein Deployment würde diese Änderung überschreiben. Erst den Live-Code ins Repo übernehmen\n"
        "(oder das Deployment bewusst mit 'Abweichung ignorieren' erzwingen).",
        file=sys.stderr,
    )
    return 1


if __name__ == "__main__":
    sys.exit(main())
