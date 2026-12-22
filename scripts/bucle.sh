#!/usr/bin/env bash
# Genera y publica los datos cada 15 minutos dentro de una misma ejecución.
# GitHub retrasa o se salta muchas tareas programadas: así una sola que arranque cubre varias horas
# y la siguiente, que espera en cola, toma el relevo.
# Variables: REPO_URL (destino con permiso), DURACION y CADA (segundos), UNA_VEZ=1 para una sola vuelta.
set -uo pipefail
DURACION=${DURACION:-19200}
CADA=${CADA:-900}
fallos=0

publicar() {
  local copia; copia=$(mktemp -d)
  cp -r out/. "$copia"/ && cp README-datos.md "$copia/README.md" || return 1
  ( cd "$copia" && git init -q -b datos \
    && git config user.name 'github-actions[bot]' \
    && git config user.email '41898282+github-actions[bot]@users.noreply.github.com' \
    && git add -A && git commit -qm "Datos $(date -u +%Y-%m-%dT%H:%MZ)" \
    && git push -qf "$REPO_URL" datos )
  local estado=$?
  rm -rf "$copia"
  return $estado
}

# De lunes a viernes entre las 00:00 y las 21:30 UTC hay alguna bolsa abierta.
con_bolsa() {
  local dia minuto
  dia=$(date -u +%u); minuto=$((10#$(date -u +%H) * 60 + 10#$(date -u +%M)))
  [ "$dia" -le 5 ] && [ "$minuto" -le 1290 ]
}

while true; do
  inicio=$SECONDS
  rm -rf out
  if node scripts/generar.mjs prev out; then
    node scripts/sentimiento.mjs prev out || cp prev/sentimiento.json out/ 2>/dev/null || true
    if publicar; then fallos=0; cat out/estado.json; echo; else fallos=$((fallos + 1)); echo "No se ha podido publicar."; fi
    rm -rf prev && mv out prev
  else
    fallos=$((fallos + 1))
  fi
  if [ "$fallos" -ge 3 ]; then echo "Tres vueltas seguidas sin publicar."; exit 1; fi
  if [ "${UNA_VEZ:-0}" = 1 ]; then exit "$fallos"; fi
  espera=$((CADA - (SECONDS - inicio))); [ "$espera" -gt 0 ] || espera=5
  if [ $((SECONDS + espera)) -ge "$DURACION" ]; then break; fi
  sleep "$espera"
  con_bolsa || break
done
[ "$fallos" -eq 0 ]
