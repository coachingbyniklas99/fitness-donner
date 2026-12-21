#!/usr/bin/env python3
"""Findet (oder legt an) einen KV-Namespace für die Testumgebung und trägt seine ID in eine wrangler.toml ein.

Aufruf:  test-kv.py TITEL WRANGLER_TOML
Ersetzt in der Datei den Platzhalter TEST_KV_ID durch die ID des Namespace mit diesem Titel.
Braucht CLOUDFLARE_API_TOKEN und CLOUDFLARE_ACCOUNT_ID. Berührt nur Namespaces, deren Titel mit "fitnessdonner-test-" beginnt.
"""
import json
import os
import sys
import urllib.request

titel, datei = sys.argv[1], sys.argv[2]
if not titel.startswith("fitnessdonner-test-"):
    sys.exit("Nur Test-Namespaces (fitnessdonner-test-…) erlaubt.")
konto = os.environ["CLOUDFLARE_ACCOUNT_ID"]
basis = f"https://api.cloudflare.com/client/v4/accounts/{konto}/storage/kv/namespaces"
kopf = {"Authorization": f"Bearer {os.environ['CLOUDFLARE_API_TOKEN']}", "Content-Type": "application/json"}


def abruf(url, daten=None):
    req = urllib.request.Request(url, headers=kopf, data=json.dumps(daten).encode() if daten else None,
                                 method="POST" if daten else "GET")
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


ns_id = None
seite = 1
while ns_id is None:
    d = abruf(f"{basis}?per_page=100&page={seite}")
    for ns in d.get("result") or []:
        if ns.get("title") == titel:
            ns_id = ns["id"]
    if len(d.get("result") or []) < 100:
        break
    seite += 1
if ns_id is None:
    ns_id = abruf(basis, {"title": titel})["result"]["id"]
    print(f"KV-Namespace {titel} angelegt.")
else:
    print(f"KV-Namespace {titel} gefunden.")
text = open(datei, encoding="utf-8").read()
if "TEST_KV_ID" not in text:
    sys.exit("Platzhalter TEST_KV_ID fehlt in " + datei)
open(datei, "w", encoding="utf-8").write(text.replace("TEST_KV_ID", ns_id))
