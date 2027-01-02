import { describe, expect, it } from 'vitest'

import { signWebhookPayload, validateWebhookTargetUrl } from '../webhooks.server'
import { tokenHasScope } from '../agent-auth.server'

describe('signed webhooks', () => {
  it('signs timestamp + body deterministically as lowercase hex', async () => {
    const first = await signWebhookPayload('test-secret-123456', 1700000000, '{"ok":true}')
    const same = await signWebhookPayload('test-secret-123456', 1700000000, '{"ok":true}')
    const other = await signWebhookPayload('test-secret-123456', 1700000001, '{"ok":true}')
    expect(first).toMatch(/^[0-9a-f]{64}$/)
    expect(first).toBe(same)
    expect(first).not.toBe(other)
  })

  it('allows only public https targets', () => {
    expect(validateWebhookTargetUrl('https://hooks.example.com/pinloom')).toBe('https://hooks.example.com/pinloom')
    expect(validateWebhookTargetUrl('http://hooks.example.com/pinloom')).toBeNull()
    expect(validateWebhookTargetUrl('https://localhost/hook')).toBeNull()
    expect(validateWebhookTargetUrl('https://127.0.0.1/hook')).toBeNull()
    expect(validateWebhookTargetUrl('https://10.0.0.5/hook')).toBeNull()
    expect(validateWebhookTargetUrl('https://192.168.1.20/hook')).toBeNull()
    expect(validateWebhookTargetUrl('https://169.254.169.254/latest')).toBeNull()
    expect(validateWebhookTargetUrl('https://user:pass@example.com/hook')).toBeNull()
  })
})

describe('OAuth token scope implications', () => {
  it('treats null scopes as manual full-access tokens and denies unknown scope lists', () => {
    expect(tokenHasScope(null, 'destructive')).toBe(true)
    expect(tokenHasScope([], 'read')).toBe(false)
    expect(tokenHasScope(['read'], 'notes:write')).toBe(false)
    expect(tokenHasScope(['admin'], 'notes:write')).toBe(true)
    expect(tokenHasScope(['admin'], 'destructive')).toBe(false)
  })
})
