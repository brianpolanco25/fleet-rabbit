# Cola de deploy

Solo lo que un push **no** aplica solo: migraciones con pasos manuales, variables de
entorno nuevas en Dokploy, volúmenes, puertos, backfills, provisión externa. Un
redeploy o rebuild no va aquí.

Las migraciones goose las aplica el servicio `migrate` al arrancar el stack.

Formato: `- [ ] #<id> <name> — <qué aplicar>`

- [ ] #1 ingesta-gps-traccar-rabbitmq-timescale — primer deploy: variables `POSTGRES_PASSWORD` y `RABBITMQ_PASSWORD` en Dokploy; volúmenes `pgdata`, `traccardata`, `rabbitdata`; sin firewall que abrir: Docker publica 5027/5023/5004 en 0.0.0.0 (el 5055 solo en 127.0.0.1).
- [ ] #5 api-auth-y-tenants — en Dokploy, enrutar el dominio de la app con prefijo /api al servicio api puerto 8080 (HTTPS por Traefik, sin puerto publicado); sembrar el primer usuario admin con el SQL de specs/api-auth-y-tenants/design.md § Alta de usuarios (CREATE EXTENSION pgcrypto). La migración 00002 la aplica migrate.
- [ ] #3 deploy-fase-1-en-servidor-cabbity — crear en Dokploy el proyecto `fleet-rabbit` (env `production`) y una app Compose: `composeType=docker-compose`, `sourceType=github` (githubId `v1sEZtcMrrk5hRGECXgtP`), `brianpolanco25/fleet-rabbit`, rama `main`, `composePath=./deploy/compose.yml`, `autoDeploy=true`, sin dominios; variables `POSTGRES_PASSWORD` y `RABBITMQ_PASSWORD` (generadas con `openssl rand -hex 24`, solo en Dokploy). Anotar el `appName`; verificar con `SMOKE_SSH=cabbity SMOKE_PROJECT=<appName> ./init.sh smoke`.
