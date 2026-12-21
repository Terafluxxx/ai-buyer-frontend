<script setup>
import { onMounted, reactive, ref } from 'vue'
import { getRoute, getPurchases, getSuppliers } from '../api/purchases'
import { formatMoney, formatDateTime } from '../utils/format'
import { today, daysAgo } from '../utils/dates'
import { fetchAll } from '../utils/fetchAll'
import { errorMessage } from '../utils/errors'
import { byId, statuses, stateLabel } from '../utils/purchases'
import AppPagination from '../components/AppPagination.vue'

const filters = reactive({ dateFrom: daysAgo(29), dateTo: today(), status: '', supplierId: '' })
const suppliers = ref({})
const route = ref()
const report = ref()
const loading = ref(false)
const error = ref('')
let applied
async function load(page) {
  loading.value = true
  error.value = ''
  try {
    if (page === undefined) applied = { ...filters }
    if (applied.dateFrom > applied.dateTo) {
      error.value = 'Начало периода позже окончания'
      report.value = null
      return
    }
    report.value = await getPurchases({ ...applied, page: page ?? 0 })
  } catch (e) {
    error.value = errorMessage(e)
    report.value = null
  } finally {
    loading.value = false
  }
}
onMounted(async () => {
  try {
    const [access, list] = await Promise.all([getRoute(), fetchAll(getSuppliers)])
    route.value = access
    suppliers.value = byId(list)
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
})
</script>
<template>
  <div class="page-header">
    <div>
      <h1>Заявки на закупку</h1>
      <span class="muted">{{
        route?.role === 'MANAGER'
          ? 'Руководитель · Откройте заявку для согласования'
          : 'Реестр и отчёт по дате создания'
      }}</span>
    </div>
    <RouterLink v-if="route && route.role !== 'MANAGER'" class="btn btn-primary" to="/purchases/new"
      >+ Новая заявка</RouterLink
    >
  </div>
  <form class="card row" @submit.prevent="load()">
    <label class="field"
      >С даты (UTC)<input v-model="filters.dateFrom" type="date" required :max="today()"
    /></label>
    <label class="field"
      >По дату (UTC)<input v-model="filters.dateTo" type="date" required :max="today()"
    /></label>
    <label class="field"
      >Статус закупки<select v-model="filters.status">
        <option value="">Все статусы</option>
        <option v-for="(name, key) in statuses" :key="key" :value="key">{{ name }}</option>
      </select></label
    >
    <label class="field"
      >Поставщик<select v-model="filters.supplierId">
        <option value="">Все поставщики</option>
        <option v-for="(name, key) in suppliers" :key="key" :value="key">{{ name }}</option>
      </select></label
    >
    <button class="btn" :disabled="loading">Сформировать отчёт</button>
  </form>
  <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>
  <p v-else-if="loading" role="status">Обновляем отчёт…</p>
  <template v-else-if="report">
    <div class="metrics">
      <div class="card">
        <span>Всего заявок</span><strong>{{ report.totalElements }}</strong>
      </div>
      <div class="card">
        <span>Согласовано</span><strong>{{ report.approved }}</strong>
      </div>
      <div class="card">
        <span>Отклонено</span><strong>{{ report.rejected }}</strong>
      </div>
      <div class="card">
        <span>Сумма всех заявок</span><strong>{{ formatMoney(report.totalCost, 'RUB') }}</strong>
      </div>
    </div>
    <section class="card">
      <h2>Заявки за период</h2>
      <p class="muted">
        Сумма включает черновики и отменённые заявки. Решения учитываются и после заказа.
      </p>
      <div v-if="report.items.length" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Заявка</th>
              <th>Создана</th>
              <th>Поставщик</th>
              <th>Состояние</th>
              <th class="num">Сумма</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in report.items" :key="row.id">
              <td>
                <RouterLink :to="'/purchases/' + row.id">№ {{ row.id }}</RouterLink>
              </td>
              <td>{{ formatDateTime(row.createdAt) }}</td>
              <td>{{ suppliers[row.supplierId] }}</td>
              <td>
                <span class="pill">{{ stateLabel(row) }}</span>
              </td>
              <td class="num">{{ formatMoney(row.totalCost, row.currency) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="empty">За выбранный период заявок нет</p>
      <AppPagination
        :page="report.page"
        :total-pages="report.totalPages"
        :total-elements="report.totalElements"
        @change="load"
      />
    </section>
  </template>
</template>
<style scoped>
.metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}
.metrics span {
  color: var(--muted);
}
strong {
  display: block;
  font-size: 21px;
  margin-top: 6px;
  overflow-wrap: anywhere;
}
</style>
