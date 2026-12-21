# Worker per GitHub bereitstellen

Seit 21.12.2026 liegt der vollständige Live-Code beider Worker im Repo, und eine GitHub Action schaltet Änderungen live.

| Worker | Code | Konfiguration |
|---|---|---|
| `fitnessdonner-gutscheine` (Buchung, Gutscheine, Karten, Kurse, Mitglieder, Mails, Stripe) | `worker/gutscheine/worker.js` | `worker/gutscheine/wrangler.toml` |
| `fitnessdonner-chat` (Chatbot Donny) | `worker/chat/worker.js` | `worker/chat/wrangler.toml` |

Der Code wird unverändert hochgeladen (`no_bundle`). Live-Code und Datei im Repo sind also Byte für Byte gleich; die Action prüft das nach jedem Deployment.

## So ändert man den Worker

1. `worker/<name>/worker.js` ändern (ein Branch oder direkt eine Datei-Änderung), Pull Request öffnen.
2. Die Action prüft automatisch: Syntax und Trockenlauf. Nichts geht live.
3. Nach dem Zusammenführen in `main` startet das Deployment und **wartet auf die Freigabe** in der Umgebung `live` (Knopf „Review deployments“ im Lauf unter Actions).
4. Nach der Freigabe prüft die Action zuerst, ob jemand den Worker zwischenzeitlich direkt in Cloudflare geändert hat. Falls ja, bricht sie ab, statt diese Änderung zu überschreiben.
5. Danach lädt sie hoch und vergleicht den Live-Code mit der Datei im Repo.

Von Hand: Actions → „Worker bereitstellen“ → Run workflow. Ohne Haken bei „Wirklich live schalten?“ wird nur geprüft.

## Wichtig

- **Die `wrangler.toml` muss dem Live-Zustand entsprechen.** Was dort fehlt (Zeitpläne, Variablen, KV, Dienstbindung), löscht das nächste Deployment in Cloudflare. Neue Variable oder neuer Zeitplan: erst in der Datei eintragen, dann deployen. Nicht mehr im Dashboard anlegen.
- **Secrets bleiben im Cloudflare-Dashboard** (Settings → Variables and Secrets) und werden vom Deployment nicht berührt. Nach einer Secret-Änderung weiterhin „Version befördern“.
- **Notfall-Rückfall:** Cloudflare → Worker → Deployments → frühere Version → Rollback. Das geht unabhängig von GitHub.
- Direkte Änderungen im Cloudflare-Editor sind weiter möglich, aber das nächste Deployment bricht dann wegen der Abweichungsprüfung ab, bis der Live-Code ins Repo übernommen ist.
- Frühere Stände (`worker-code-23` bis `37`, `live-stand/`, `patches/`) bleiben als Archiv. `ALT-wrangler.toml.nicht-benutzen` ist die alte Konfiguration vom September; nicht verwenden.

## Einmalige Einrichtung (erledigt, wenn die Secrets stehen)

GitHub → Repo → Settings → Environments → `live` anlegen:
- Required reviewers: Niklas (dann wartet jedes Deployment auf einen Klick)
- Environment secrets (nur dort, nicht als Repo-Secrets, damit sie nur nach der Freigabe nutzbar sind):
  - `CLOUDFLARE_API_TOKEN`: Token mit Vorlage „Edit Cloudflare Workers“, nur für das eigene Konto, Ablauf 1 Jahr (danach neu anlegen und hier ersetzen)
  - `CLOUDFLARE_ACCOUNT_ID`: `20164541f763dd40484eaf620d77594c`
