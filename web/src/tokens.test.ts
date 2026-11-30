// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ICON_NAMES } from './components/icons'

const LITERAL = /#[0-9a-f]{3,8}\b|rgba?\(|hsl/i

describe('tokens', () => {
  it('src/ no contiene colores literales (solo var(--…))', () => {
    const files = (readdirSync(__dirname, { recursive: true }) as string[])
      .filter((f) => /\.(vue|css|ts)$/.test(f) && !f.endsWith('.test.ts'))
    const hits: string[] = []
    for (const f of files) {
      readFileSync(join(__dirname, f), 'utf8').split('\n').forEach((l, i) => {
        if (LITERAL.test(l)) hits.push(`${f}:${i + 1}: ${l.trim()}`)
      })
    }
    expect(hits).toEqual([])
  })
  it('ICON_NAMES coincide con los SVG de design/', () => {
    const dir = join(__dirname, '../../design/design-system/assets/Icons')
    const names = readdirSync(dir).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)).sort()
    expect([...ICON_NAMES].sort()).toEqual(names)
    expect(ICON_NAMES).toHaveLength(24)
  })
})
