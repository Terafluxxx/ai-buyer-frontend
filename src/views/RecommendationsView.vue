<script setup>
import { onMounted, ref, watch } from 'vue'
import { getRoute } from '../api/purchases'
import { getRecommendations } from '../api/analytics'
import { useAnalysis } from '../composables/useAnalysis'
import { STATUSES } from '../utils/recommendationStatus'
import { formatDate, formatMoney, formatNumber } from '../utils/format'
import AppPagination from '../components/AppPagination.vue'
import StatusBadge from '../components/StatusBadge.vue'

const { result, loading, waiting, error, load } = useAnalysis(getRecommendations)

const filter = ref('PURCHASE')
const expanded = ref(null)

function loadPage(page = 0, snapshotId) {
  const onlyPurchasable = filter.value === 'PURCHASE'
  const status = onlyPurchasable || filter.value === 'ALL' ? undefined : filter.value
  expanded.value = null
  return load({ page, snapshotId, onlyPurchasable, status })
}

function toggle(id) {
  expanded.value = expanded.value === id ? null : id
}

const canCreate = ref(false)
onMounted(async () => {
  await loadPage()
  try {
    canCreate.value = (await getRoute()).role !== 'MANAGER'
  } catch {
    canCreate.value = false
  }
})
watch(filter, () => loadPage())
</script>

<template>
  <div class="page-header">
    <div>
      <h1>Рекомендации</h1>
      <p v-if="result" class="muted">
        Продажи за период {{ formatDate(result.snapshot.periodFrom) }} —
        {{ formatDate(result.snapshot.periodTo) }}
      </p>
    </div>
    <div class="row">
      <select v-model="filter" aria-label="Фильтр рекомендаций">
        <option value="PURCHASE">Нужна закупка</option>
        <option value="ALL">Все товары</option>
        <option v-for="(label, status) in STATUSES" :key="status" :value="status">
          {{ label }}
        </option>
      </select>
      <button class="btn" :disabled="loading" @click="loadPage()">Обновить</button>
    </div>
  </div>

  <p v-if="error" class="alert alert-error">{{ error }}</p>
  <p v-else-if="waiting" class="alert alert-info" role="status">
    Сервер готовит первый расчёт. Чтобы проверить готовность, нажмите «Обновить».
  </p>
  <p v-else-if="loading" class="empty" role="status">Загружаем рекомендации…</p>

  <section v-else-if="result" class="card">
    <p v-if="result.snapshot.isStale" class="alert alert-info">
      Показан предыдущий расчёт. Нажмите «Обновить», чтобы загрузить новый снимок.
    </p>
    <div v-if="result.items.length" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Товар</th>
            <th>Состояние</th>
            <th class="num">Остаток</th>
            <th class="num">Продаж в день</th>
            <th class="num">Хватит на, дн.</th>
            <th class="num">Точка заказа</th>
            <th class="num">Целевой запас</th>
            <th class="num">Купить, шт.</th>
            <th class="num">Стоимость</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <template v-for="row in result.items" :key="row.id">
            <tr>
              <td>
                <RouterLink :to="`/products/${row.productId}`">{{ row.productName }}</RouterLink>
                <div class="muted small">{{ row.sku }}</div>
              </td>
              <td><StatusBadge :status="row.status" /></td>
              <td class="num">{{ row.currentStock }}</td>
              <td class="num">{{ formatNumber(row.averageDailySales) }}</td>
              <td class="num">{{ formatNumber(row.stockDays) }}</td>
              <td class="num">{{ formatNumber(row.reorderPoint) }}</td>
              <td class="num">{{ formatNumber(row.targetStock) }}</td>
              <td class="num">
                <strong>{{ row.recommendedQuantity }}</strong>
              </td>
              <td class="num">
                {{ formatMoney(row.estimatedCost, result.snapshot.policy.currency) }}
              </td>
              <td>
                <div class="recommendation-actions">
                  <RouterLink
                    v-if="
                      canCreate &&
                      row.recommendedQuantity > 0 &&
                      row.supplierId &&
                      !result.snapshot.isStale
                    "
                    class="btn btn-small btn-primary"
                    :to="{ path: '/purchases/new', query: { recommendation: row.id } }"
                    >Создать заявку</RouterLink
                  >
                  <button
                    class="btn btn-small"
                    :aria-expanded="expanded === row.id"
                    @click="toggle(row.id)"
                  >
                    {{ expanded === row.id ? 'Скрыть' : 'Почему?' }}
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="expanded === row.id" class="reason-row">
              <td colspan="10">{{ row.reason }}</td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
    <div v-else class="empty">Нет товаров по этому фильтру</div>

    <AppPagination
      :page="result.page"
      :total-pages="result.totalPages"
      :total-elements="result.totalElements"
      @change="loadPage($event, result.snapshot.id)"
    />
  </section>
</template>

<style scoped>
.small {
  font-size: 12px;
}

.recommendation-actions {
  display: grid;
  gap: 8px;
  white-space: nowrap;
}

.recommendation-actions .btn {
  justify-content: center;
}

.reason-row td {
  background: var(--primary-soft);
  color: var(--text);
}
</style>
