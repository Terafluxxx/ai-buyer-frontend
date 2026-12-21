<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { inbox, markRead } from '../api/purchases'
import { errorMessage } from '../utils/errors'
import { formatDateTime } from '../utils/format'

const router = useRouter()
const events = ref({ items: [], unread: 0 })
const dialog = ref()
const error = ref('')
let timer
let request = 0
async function refresh() {
  const id = ++request
  try {
    const data = await inbox()
    if (id === request) {
      events.value = data
      error.value = ''
    }
  } catch (e) {
    if (id === request) error.value = errorMessage(e)
  }
}
function showInbox() {
  dialog.value.showModal()
  refresh()
}
async function open(item) {
  try {
    if (!item.readAt) await markRead(item.id)
    dialog.value.close()
    refresh()
    router.push({ path: '/purchases/' + item.purchaseId, query: { event: item.id } })
  } catch (e) {
    error.value = errorMessage(e)
  }
}
onMounted(() => {
  refresh()
  timer = setInterval(refresh, 5000)
})
onUnmounted(() => clearInterval(timer))
</script>
<template>
  <button class="btn notify" @click="showInbox">
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      aria-hidden="true"
    >
      <path d="M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20a2 2 0 0 0 4 0" />
    </svg>
    Уведомления <strong v-if="events.unread" aria-live="polite">{{ events.unread }}</strong>
  </button>
  <dialog ref="dialog" aria-labelledby="inbox-title">
    <div class="page-header">
      <h2 id="inbox-title">Уведомления</h2>
      <button class="btn" @click="dialog.close()">Закрыть</button>
    </div>
    <p v-if="error" role="alert" class="alert alert-error">{{ error }}</p>
    <p v-else-if="!events.items.length" class="muted">Пока нет уведомлений</p>
    <button v-for="item in events.items" :key="item.id" class="event" @click="open(item)">
      <span><strong v-if="!item.readAt">Новое · </strong>{{ item.message }}</span>
      <small>{{ formatDateTime(item.createdAt) }}</small>
    </button>
  </dialog>
</template>
<style scoped>
.notify {
  margin: 12px 0;
}
strong {
  color: var(--primary);
}
dialog {
  width: min(460px, 94vw);
  border: 0;
  border-radius: 14px;
  padding: 24px;
  color: var(--text);
}
dialog::backdrop {
  background: #131d3655;
}
.event {
  display: grid;
  gap: 4px;
  width: 100%;
  text-align: left;
  font: inherit;
  border: none;
  background: white;
  border-top: 1px solid var(--border);
  padding: 14px 8px;
  cursor: pointer;
}
.event:hover {
  background: var(--primary-soft);
}
small {
  color: var(--muted);
}
</style>
