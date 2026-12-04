#!/bin/bash
set -eu
cd -- "$(dirname -- "$0")"
if ! command -v python3 >/dev/null 2>&1; then
  printf '%s\n' 'Python 3 fehlt. Zum Anschauen index.html im App-Ordner öffnen.'
  exit 1
fi
exec python3 - "$@" <<'PY'
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import sys

here = Path.cwd()
root = here / "App" if (here / "App" / "index.html").is_file() else here
if not (root / "index.html").is_file():
    sys.exit("App-Dateien fehlen. Bitte das vollständige ZIP entpacken.")
no_open = "--no-open" in sys.argv[1:]
url = "http://127.0.0.1:8765/"
try:
    with ThreadingHTTPServer(("127.0.0.1", 8765), partial(SimpleHTTPRequestHandler, directory=root)) as server:
        print("MS31 Goalie Academy: " + url, flush=True)
        print("Zum Beenden in diesem Fenster Ctrl+C drücken.", flush=True)
        if sys.platform == "darwin" and not no_open:
            subprocess.run(["/usr/bin/open", "-a", "Safari", url], check=False)
        server.serve_forever()
except KeyboardInterrupt:
    print("\nMS31 beendet.")
except OSError as err:
    sys.exit(f"MS31 konnte nicht starten. Bitte ggf. eine bereits laufende lokale Vorschau beenden. ({err})")
PY
