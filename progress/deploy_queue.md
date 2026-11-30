# Cola de deploy

Solo lo que un push **no** aplica solo: migraciones con pasos manuales, variables de
entorno nuevas en Dokploy, volúmenes, puertos, backfills, provisión externa. Un
redeploy o rebuild no va aquí.

Las migraciones goose las aplica el servicio `migrate` al arrancar el stack.

Formato: `- [ ] #<id> <name> — <qué aplicar>`

- [ ] #1 ingesta-gps-traccar-rabbitmq-timescale — primer deploy: variables `POSTGRES_PASSWORD` y `RABBITMQ_PASSWORD` en Dokploy; volúmenes `pgdata`, `traccardata`, `rabbitdata`; puertos 5027/5023/5004 abiertos en el firewall del VPS.
