import { effectScope } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAnalysis } from '../useAnalysis'

describe('useAnalysis', () => {
  let scope

  beforeEach(() => {
    scope = effectScope()
  })

  afterEach(() => {
    scope.stop()
    vi.useRealTimers()
  })

  it('запрашивает тот же фильтр после ответа о первом расчёте', async () => {
    vi.useFakeTimers()
    const snapshot = { items: [], snapshot: { id: '12' } }
    const request = vi
      .fn()
      .mockRejectedValueOnce({
        response: { status: 409, data: { code: 'ANALYTICS_NOT_READY' } },
      })
      .mockResolvedValueOnce(snapshot)
    const analysis = scope.run(() => useAnalysis(request))

    await analysis.load({ status: 'CRITICAL' })
    expect(analysis.waiting.value).toBe(true)
    expect(analysis.error.value).toBe('')
    await vi.runOnlyPendingTimersAsync()

    expect(request).toHaveBeenCalledTimes(2)
    expect(request.mock.calls[1][0].status).toBe('CRITICAL')
    expect(analysis.result.value).toBe(snapshot)
    expect(analysis.waiting.value).toBe(false)
  })

  it('игнорирует опоздавший ответ после смены фильтра', async () => {
    let resolveFirst
    const first = new Promise((resolve) => {
      resolveFirst = resolve
    })
    const second = { items: [], snapshot: { id: '13' } }
    const request = vi.fn().mockReturnValueOnce(first).mockResolvedValueOnce(second)
    const analysis = scope.run(() => useAnalysis(request))

    const loadingFirst = analysis.load({ status: 'CRITICAL' })
    await analysis.load({ status: 'NORMAL' })
    resolveFirst({ items: [], snapshot: { id: '12' } })
    await loadingFirst

    expect(request.mock.calls[0][0].signal.aborted).toBe(true)
    expect(analysis.result.value).toBe(second)
    expect(analysis.loading.value).toBe(false)
  })
})
