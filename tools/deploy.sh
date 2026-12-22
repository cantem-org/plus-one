#!/usr/bin/env bash
# Builds and updates the public copy. Usage: bash tools/deploy.sh [--server]   (--server: also send server.js and restart)
# The computer refuses everything except the game's port. For the upload, this lets in requests that carry a random
# one-time token, to the files service only, then writes the closed rules back, also when something fails.
set -euo pipefail; cd "$(dirname "$0")/.."
[ -f host/deploy.env ] || { echo "Missing host/deploy.env (see host/deploy.env.example)"; exit 1; }; . host/deploy.env
U=https://plus-one.$H F=https://$P-$C-files-1.$H/api/v1/files/home/user/plus-one
python3 -c 'import json,os,sys,datetime as d; e=json.load(open(os.path.expanduser("~/.hoody/config.json"))); s=json.dumps(e); import re
t=max(re.findall(r"\"expiresAt\": \"([^\"]+)\"",s)); sys.exit(d.datetime.fromisoformat(t.replace("Z","+00:00"))<d.datetime.now(d.timezone.utc)+d.timedelta(minutes=10))' \
  || { echo "The Hoody login has expired. In a normal terminal: hoody computers list"; exit 1; }
doc() { hoody computers proxy permissions get -c $C -o json; }
rules() { local v; v=$(doc | python3 -c 'import json,sys; print("file:v%d" % json.load(sys.stdin)["file_version"])')   # groups come on stdin, so a token never shows in the process list
  hoody computers proxy permissions set -c $C --project $P --groups @- --permissions "$1" --default deny --if-match "$v" -o json >/dev/null; }
code() { curl -s -m 10 -o /dev/null -w '%{http_code}' -H "x-deploy: $T" "$F/server.js" || true; }
closed() { trap - EXIT; local i; for i in 1 2 3; do echo '{"players":{"type":"ip","range":"0.0.0.0/0"}}' | rules '{"players":{"http":8080}}' && break; sleep 2; done
  for i in $(seq 20); do [ "$(code)" = 403 ] && { echo "closed again"; return; }; sleep 2; done
  echo "STILL OPEN. Check: hoody computers proxy permissions get -c $C"; exit 1; }
send() { curl -sf -m 120 -X PUT -H "x-deploy: $T" --data-binary @"host/$1" "$F/$1" >/dev/null; echo "sent $1"; }

bun tools/build.mjs; cp plus-one.html host/
T=$(python3 -c 'import secrets; print(secrets.token_hex(32))'); trap closed EXIT
echo '{"players":{"type":"ip","range":"0.0.0.0/0"},"deploy":{"type":"token","header":"x-deploy","value":"'"$T"'"}}' | rules '{"players":{"http":8080},"deploy":{"files":true}}'
for i in $(seq 20); do s=$(code); [ "$s" = 403 ] || break; sleep 2; done; echo "open after $i tries ($s)"
send plus-one.html; if [ "${1:-}" = --server ]; then send card.jpg; send server.js; fi
closed
if [ "${1:-}" = --server ]; then hoody computers restart $C >/dev/null 2>&1 || true; echo "restarting (about 30 s)"; sleep 20; fi
want=$(sha256sum < plus-one.html)
for i in $(seq 30); do sleep 2; got=$(curl -s -m 10 --compressed $U/ | sed -E 's#(</title>)(<meta (property="og|name="twitter)[^>]*>)+#\1#' | sha256sum); [ "$got" = "$want" ] && { echo "live: $U"; exit 0; }; done
echo "The live page is not the one built here"; exit 1
