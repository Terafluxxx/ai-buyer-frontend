<script setup>
import { onMounted } from 'vue'
import { getDashboard } from '../api/analytics'
import { useAnalysis } from '../composables/useAnalysis'
import { formatMoney, formatNumber } from '../utils/format'
import StatusBadge from '../components/StatusBadge.vue'

const { result: dashboard, loading, waiting, error, load } = useAnalysis(getDashboard)

onMounted(load)
</script>

<template>
  <div class="page-header">
    <div>
      <h1>Дашборд</h1>
      <p class="muted">Состояние склада и потребность в закупках</p>
    </div>
    <button class="btn" :disabled="loading" @click="load()">Обновить</button>
  </div>

  <p v-if="error" class="alert alert-error">{{ error }}</p>
  <p v-else-if="waiting" class="alert alert-info" role="status">
    Сервер готовит первый расчёт. Чтобы проверить готовность, нажмите «Обновить».
  </p>
  <p v-else-if="loading" class="empty" role="status">Загружаем дашборд…</p>

  <template v-else-if="dashboard">
    <p v-if="dashboard.snapshot.isStale" class="alert alert-info">
      Показан предыдущий расчёт. Нажмите «Обновить», чтобы загрузить новый снимок.
    </p>

    <div class="stats">
      <div class="stat">
        <div class="stat-label">Всего товаров</div>
        <div class="stat-value">{{ dashboard.totalProducts }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Критических</div>
        <div class="stat-value critical">{{ dashboard.criticalProducts }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Товаров к закупке</div>
        <div class="stat-value warning">{{ dashboard.productsToPurchase }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Риск дефицита</div>
        <div class="stat-value">{{ dashboard.potentialStockouts }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Рекомендуемый бюджет</div>
        <div
          v-if="
            dashboard.unpricedRecommendations > 0 &&
            dashboard.unpricedRecommendations === dashboard.productsToPurchase
          "
          class="stat-value muted"
        >
          —
        </div>
        <div v-else class="stat-value">
          {{ formatMoney(dashboard.recommendedBudget, dashboard.snapshot.policy.currency) }}
        </div>
        <div v-if="dashboard.unpricedRecommendations" class="muted small">
          Позиций без цены: {{ dashboard.unpricedRecommendations }}
        </div>
      </div>
    </div>

    <section class="card">
      <div class="section-header">
        <h2>Требуют закупки</h2>
        <RouterLink to="/recommendations">Все рекомендации →</RouterLink>
      </div>

      <div v-if="dashboard.recommendations.length" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Товар</th>
              <th>Состояние</th>
              <th class="num">Остаток</th>
              <th class="num">Хватит на, дн.</th>
              <th class="num">Купить, шт.</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in dashboard.recommendations" :key="row.id">
              <td>
                <RouterLink :to="`/products/${row.productId}`">{{ row.productName }}</RouterLink>
              </td>
              <td><StatusBadge :status="row.status" /></td>
              <td class="num">{{ row.currentStock }}</td>
              <td class="num">{{ formatNumber(row.stockDays) }}</td>
              <td class="num">
                <strong>{{ row.recommendedQuantity }}</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="empty">Сейчас нет рекомендаций к закупке</div>
    </section>
  </template>
</template>

<style scoped>
.critical {
  color: var(--danger);
}

.warning {
  color: var(--warning);
}

.small {
  font-size: 12px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
</style>
