import { onScopeDispose, ref, shallowRef } from 'vue'
import { errorMessage } from '../utils/errors'

const RETRY_DELAY = 1200
const RETRIES = 5

export function useAnalysis(request) {
  const result = shallowRef(null)
  const loading = ref(false)
  const waiting = ref(false)
  const error = ref('')
  let activeRequest
  let retryTimer

  function cancel() {
    clearTimeout(retryTimer)
    activeRequest?.abort()
  }

  async function load(params = {}, retries = RETRIES) {
    cancel()
    activeRequest = new AbortController()
    const { signal } = activeRequest
    result.value = null
    error.value = ''
    loading.value = true

    try {
      const data = await request({ ...params, signal })
      if (signal.aborted) return
      result.value = data
      waiting.value = false
    } catch (e) {
      if (signal.aborted) return
      waiting.value = e.response?.status === 409 && e.response.data?.code === 'ANALYTICS_NOT_READY'
      if (!waiting.value) {
        error.value = errorMessage(e)
      } else if (retries > 0) {
        retryTimer = setTimeout(() => load(params, retries - 1), RETRY_DELAY)
      }
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }

  onScopeDispose(cancel)

  return { result, loading, waiting, error, load }
}
