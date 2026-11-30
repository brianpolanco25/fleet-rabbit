# Skills por project

Todo subagente (spec_author, implementer, reviewer, security_auditor) carga
`ponytail:ponytail` (nivel `full`) al arrancar. Si no tiene la herramienta
`Skill`, lee `~/.claude/plugins/marketplaces/ponytail/skills/ponytail/SKILL.md`.
El reviewer revisa además con la lente de `ponytail:ponytail-review`.

| `project` | Skills y lecturas obligatorias |
|---|---|
| `backend` | `ponytail`. Sin skill de Go: seguir `docs/conventions.md` § Go y mirar el código existente de `services/` antes de crear nada. |
| `web` | `ponytail` + `frontend-design:frontend-design` + `unslop:unslop` (obligatorio, regla de Brian 2026-11-30) + leer `design/HANDOFF.md`, `design/design-system/README.md` y el `.dc.html` del prototipo de la pantalla. |
| `infra` | `ponytail`. Leer `docs/architecture.md` § Despliegue y la sección Dokploy del `CLAUDE.md` global (API key en `~/.config/dokploy/cabbity.env`, nunca impresa ni copiada). |
| `harness` | `ponytail`. |

Opcional en cualquiera: `caveman` solo para razonamiento y reportes al leader,
nunca para archivos del repo.
