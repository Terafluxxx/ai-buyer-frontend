<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  createDraft,
  getRoute,
  getOffers,
  getSuppliers,
  getRecommendation,
  transition,
} from '../api/purchases'
import { getProducts } from '../api/products'
import { fetchAll } from '../utils/fetchAll'
import { errorMessage } from '../utils/errors'
import { byId } from '../utils/purchases'
import { formatMoney } from '../utils/format'

const router = useRouter()
const recId = useRoute().query.recommendation
const access = ref()
const product = ref('')
const supplier = ref('')
const suppliers = ref({})
const products = ref({})
const offers = ref([])
const offer = computed(() => offers.value.find((row) => row.supplierId === supplier.value))
const quantity = ref(1)
const error = ref('')
const fieldError = ref('')
const loading = ref(true)
const saving = ref(false)
const draft = ref(null)
let key, lastBody

async function loadOffers(preferred) {
  supplier.value = ''
  offers.value = []
  if (!product.value) return
  loading.value = true
  error.value = ''
  fieldError.value = ''
  try {
    offers.value = await fetchAll((params) => getOffers(product.value, params))
    supplier.value = preferred || offers.value[0]?.supplierId || ''
    if (!recId) quantity.value = offer.value?.minOrder || 1
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(async () => {
  try {
    access.value = await getRoute()
    if (access.value.role === 'MANAGER') {
      error.value = 'Создание заявок доступно закупщику'
      return
    }
    const [catalog, partners] = await Promise.all([fetchAll(getProducts), fetchAll(getSuppliers)])
    products.value = byId(catalog)
    suppliers.value = byId(partners)
    if (recId) {
      if (!/^[1-9]\d*$/.test(recId)) throw new Error()
      const rec = await getRecommendation(recId)
      product.value = rec.productId
      quantity.value = rec.recommendedQuantity
      await loadOffers(rec.supplierId)
    }
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
})
async function submit() {
  if (saving.value || !offer.value) return
  saving.value = true
  error.value = ''
  fieldError.value = ''
  const line = { productId: product.value, quantity: quantity.value }
  if (recId) line.recommendationId = recId
  const input = { supplierId: supplier.value, items: [line] }
  const fingerprint = JSON.stringify(input)
  if (fingerprint !== lastBody) {
    key = crypto.randomUUID()
    lastBody = fingerprint
  }
  try {
    if (!draft.value) draft.value = await createDraft(input, key)
    await transition(draft.value, 'CREATED')
    await router.replace('/purchases/' + draft.value.id)
  } catch (e) {
    if (
      e.response?.data?.code === 'MIN_ORDER_NOT_MET' ||
      e.response?.data?.details?.some((d) => d.field === 'quantity')
    )
      fieldError.value = errorMessage(e)
    else error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <RouterLink to="/purchases">← Все заявки</RouterLink>
  <div class="page-header"><h1>Новая заявка</h1></div>
  <p v-if="error" role="alert" class="alert alert-error">{{ error }}</p>
  <p v-if="draft" role="status">
    Черновик сохранён.
    <RouterLink :to="'/purchases/' + draft.id">Открыть заявку № {{ draft.id }}</RouterLink>
  </p>
  <form v-if="access && access.role !== 'MANAGER'" class="card order" @submit.prevent="submit">
    <h2>{{ recId ? 'По рекомендации' : 'Позиция закупки' }}</h2>
    <fieldset :disabled="loading || saving || !!draft">
      <label class="field"
        >Товар
        <select v-model="product" required :disabled="!!recId" @change="loadOffers()">
          <option value="">Выберите товар</option>
          <option v-for="(name, id) in products" :key="id" :value="id">{{ name }}</option>
        </select></label
      >
      <p v-if="loading" role="status">Загружаем предложения…</p>
      <p v-else-if="product && !offers.length" class="alert alert-info">
        Для товара нет предложений поставщиков. Выберите другой товар.
      </p>
      <label class="field"
        >Поставщик
        <select v-model="supplier" required :disabled="!!recId" @change="quantity = offer.minOrder">
          <option disabled value="">Выберите предложение</option>
          <option v-for="item in offers" :key="item.id" :value="item.supplierId">
            {{ suppliers[item.supplierId] }}
          </option>
        </select></label
      >
      <p v-if="offer" class="muted">
        {{ formatMoney(offer.price, 'RUB') }} за штуку · от {{ offer.minOrder }} шт. · поставка за
        {{ offer.deliveryDays }} дн.
      </p>
      <label class="field"
        >Количество, шт.
        <input
          v-model.number="quantity"
          required
          type="number"
          step="1"
          :min="offer?.minOrder || 1"
          max="2147483647"
          :aria-invalid="!!fieldError"
          aria-describedby="quantity-error"
        />
        <span id="quantity-error" role="alert" class="field-error">{{ fieldError }}</span></label
      >
    </fieldset>
    <p v-if="access.manager" class="alert alert-info">
      Согласует {{ access.manager }}. После решения вы получите уведомление.
    </p>
    <button class="btn btn-primary" :disabled="loading || saving || !offer">
      {{ saving ? 'Отправляем…' : access.manager ? 'Отправить на согласование' : 'Создать заявку' }}
    </button>
  </form>
</template>
<style scoped>
.order {
  max-width: 580px;
}
fieldset {
  border: 0;
  margin: 0;
  padding: 0;
  min-width: 0;
}
h1 {
  margin-top: 16px;
}
</style>
