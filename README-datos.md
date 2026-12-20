# Datos de mercado de InvAssist

Rama generada automáticamente cada 15 minutos (solo los mercados abiertos) por la tarea `Datos de mercado`. Cada publicación sustituye a la anterior (un solo commit), así el repositorio no crece.

- `acciones/<mercado>.json`: cotizaciones y variaciones de cada índice (es, eu, de, fr, uk, us, ndx, jp).
- `acciones/mercados.json`: mercados disponibles.
- `estado.json`: resultado de la última ejecución.

Solo contiene datos públicos de mercado (Yahoo Finance, composición de Wikipedia). Uso personal.
