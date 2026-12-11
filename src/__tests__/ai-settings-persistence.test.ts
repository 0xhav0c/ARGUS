import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

// Regression test for the 2026-12-10 AI settings fix (Batman Monitor):
// ApiKeyManager.set() silently dropped every AI key ID because
// VALID_KEY_IDS only contained the 6 API Keys UI definitions, and
// AIService.updateConfig() left 'openaiKey' out of its allow-list.
// So AI settings never persisted and ARGUS fell back to provider 'custom'
// on every restart. These tests check the source, in the same style as
// v106-security.test.ts, so the fix cannot silently regress.
const SRC = path.resolve(__dirname, '..')

function readSrc(rel: string): string {
  return fs.readFileSync(path.join(SRC, rel), 'utf-8')
}

const AI_KEY_IDS = [
  'openai',
  'ollama_url',
  'ollama_model',
  'openai_model',
  'custom_ai_url',
  'custom_ai_model',
  'custom_ai_key',
  'ai_provider',
]

describe('AI settings persistence', () => {
  it('ApiKeyManager allow-list includes all AI key IDs', () => {
    const src = readSrc('main/services/api-key-manager.ts')
    for (const id of AI_KEY_IDS) {
      expect(src).toContain(`'${id}'`)
    }
    // The set() guard itself must stay exactly as the security test expects
    expect(src).toMatch(/if \(!VALID_KEY_IDS\.has\(keyId\)\) return/)
  })

  it('AIService.updateConfig allows openaiKey', () => {
    const src = readSrc('main/services/ai-service.ts')
    expect(src).toContain(`'openaiKey'`)
    expect(src).toMatch(/const allowed = \[[^\]]*'openaiKey'[^\]]*\]/)
  })

  it('every key updateConfig() saves is in the allow-list, and vice versa', () => {
    const ai = readSrc('main/services/ai-service.ts')
    // updateConfig saves these 8 keys via mgr.set(...)
    for (const id of AI_KEY_IDS) {
      expect(ai).toContain(`mgr.set('${id}'`)
    }
    // loadFromKeyManager reads the same 8 keys back on startup
    for (const id of AI_KEY_IDS) {
      expect(ai).toContain(`mgr.get('${id}')`)
    }
  })

  it('masked sentinel *** is never saved as a key (security audit F1)', () => {
    const ai = readSrc('main/services/ai-service.ts')
    // getConfig() masks a set key as '***' and the Settings UI sends that
    // back on save. updateConfig() must skip it, in memory and on disk,
    // or a re-save would overwrite the real key with the literal '***'.
    expect(ai).toContain(`updates.openaiKey !== '***'`)
    expect(ai).toContain(`updates.customKey !== '***'`)
    expect(ai).toContain(`updates[k] === '***'`)
  })
})
