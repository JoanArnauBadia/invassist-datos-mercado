# invassist-datos-mercado

Genera, cada 15 minutos con la bolsa abierta, las cotizaciones de los principales índices
(IBEX 35, Euro Stoxx 50, DAX 40, CAC 40, FTSE 100, S&P 500, Nasdaq 100 y Nikkei 225)
para el panorama de bolsa de InvAssist. La app lee los archivos directamente desde el
navegador, sin pasar por Vercel.

- `scripts/composicion.mjs`: composición de cada índice desde Wikipedia (una vez al día),
  con la última buena si falla.
- `scripts/generar.mjs`: precios de Yahoo (spark, 20 valores por petición) y capitalización
  (v7/quote, una vez al día). Escribe los archivos en la rama `datos`.
- `scripts/bucle.sh`: repite la generación y la publicación cada 15 minutos durante unas cinco
  horas, porque GitHub se salta muchas tareas programadas.
- `lib/market-overview.js`: copia del mismo archivo de la app (cálculo de variaciones).
  Si cambia `moverRow` en la app, copiarlo aquí.

Solo datos públicos de mercado: sin claves, sin cartera, sin datos personales.

Lectura: `https://raw.githubusercontent.com/JoanArnauBadia/invassist-datos-mercado/datos/acciones/us.json`
