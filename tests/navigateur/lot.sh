# lot.sh a b c : suites en parallèle, résumé
cd "$(dirname "$(readlink -f "$0")")"; mkdir -p /tmp/essais
timeout 100 bash go.sh bash -c 'for t in '"$*"'; do timeout 88 node -r ./ouvre.cjs $t.cjs > /tmp/essais/r-$t 2>&1 & done; wait' </dev/null
for t in $*; do echo "== $t"; grep -v "^ok" /tmp/essais/r-$t | cut -c1-380 | tail -8; done
