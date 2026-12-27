# base jetable, sites 4320 (avec base) et 4321 (sans), puis la commande donnée
cd "$(dirname "$(readlink -f "$0")")"; mkdir -p /tmp/essais/aud
pg_ctlcluster 16 main start 2>/dev/null; sleep 1.5
su postgres -c "psql -qc 'create database essai owner essai'"
VENTE_DIRECTE=oui DATABASE_URL=postgres://essai:essai@localhost/essai node local.mjs 4320 >/tmp/essais/l0.log 2>&1 & A=$!
node local.mjs 4321 vide >/tmp/essais/l1.log 2>&1 & B=$!
sleep 1.5; "$@"; kill $A $B; sleep .3
su postgres -c "psql -qc 'drop database essai with (force)'"; pg_ctlcluster 16 main stop
