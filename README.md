# Datos de mercado de InvAssist

Rama generada automáticamente cada 15 minutos (solo los mercados abiertos) por la tarea `Datos de mercado`. Cada publicación sustituye a la anterior (un solo commit), así el repositorio no crece.

- `acciones/<mercado>.json`: cotizaciones y variaciones de cada índice (es, eu, de, fr, uk, us, ndx, jp).
- `acciones/mercados.json`: mercados disponibles.
- `sentimiento.json`: Fear & Greed de la bolsa (CNN, con sus 7 indicadores y un año de histórico) y de cripto (alternative.me).
- `estado.json`: resultado de la última ejecución.

Solo contiene datos públicos de mercado (Yahoo Finance, composición de Wikipedia, índices Fear & Greed de CNN y alternative.me). Uso personal.
