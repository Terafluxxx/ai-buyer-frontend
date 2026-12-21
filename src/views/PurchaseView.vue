<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getRoute, getPurchase, getSuppliers, transition, decide } from '../api/purchases'
import { getProducts } from '../api/products'
import { errorMessage } from '../utils/errors'
import { byId, stateLabel } from '../utils/purchases'
import { fetchAll } from '../utils/fetchAll'
import { formatMoney, formatDateTime } from '../utils/format'

const route = useRoute()
const row = ref()
const access = ref()
const suppliers = ref({})
const products = ref({})
const busy = ref(false)
const error = ref('')
const message = ref('')
const manager = computed(() => access.value?.role === 'MANAGER')
let generation = 0
async function load() {
  const request = ++generation
  row.value = null
  busy.value = true
  error.value = ''
  message.value = ''
  try {
    const [data, rights, catalog, partners] = await Promise.all([
      getPurchase(route.params.id),
      getRoute(),
      fetchAll(getProducts),
      fetchAll(getSuppliers),
    ])
    if (request !== generation) return
    row.value = data
    access.value = rights
    products.value = byId(catalog)
    suppliers.value = byId(partners)
  } catch (e) {
    if (request === generation) error.value = errorMessage(e)
  } finally {
    if (request === generation) busy.value = false
  }
}
watch(() => route.fullPath, load, { immediate: true })
async function act(value) {
  if (busy.value) return
  const request = generation
  busy.value = true
  error.value = ''
  message.value = ''
  try {
    const result = await (manager.value ? decide : transition)(row.value, value)
    if (request === generation) {
      row.value = result
      message.value = 'Изменения сохранены'
    }
  } catch (e) {
    if (request === generation) error.value = errorMessage(e)
  } finally {
    if (request === generation) busy.value = false
  }
}
</script>
<template>
  <RouterLink to="/purchases">← Все заявки</RouterLink>
  <p v-if="error" role="alert" class="alert alert-error">
    {{ error }} <button class="btn" @click="load">Обновить</button>
  </p>
  <p v-if="busy" role="status">Выполняем запрос…</p>
  <p v-else-if="message" role="status" class="alert alert-success">{{ message }}</p>
  <template v-if="row">
    <div class="page-header">
      <div>
        <h1>Заявка № {{ row.id }}</h1>
        <span class="muted"
          >{{ formatDateTime(row.createdAt) }} · {{ suppliers[row.supplierId] }}</span
        >
      </div>
      <span class="pill">{{ stateLabel(row) }}</span>
    </div>
    <section class="card">
      <h2>Состав закупки</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Товар</th>
              <th>Количество</th>
              <th>Цена</th>
              <th class="num">Стоимость</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="line in row.items" :key="line.productId">
              <td>{{ products[line.productId] }}</td>
              <td>{{ line.quantity }} шт.</td>
              <td>{{ formatMoney(line.price, row.currency) }}</td>
              <td class="num">{{ formatMoney(line.lineTotal, row.currency) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="total">
        Итого <strong>{{ formatMoney(row.totalCost, row.currency) }}</strong>
      </p>
    </section>
    <section class="card">
      <h2>Маршрут заявки</h2>
      <p v-if="access.manager">
        {{ access.buyer }} · закупщик → {{ access.manager }} · руководитель → {{ access.buyer }} ·
        заказ и приёмка
      </p>
      <p v-if="row.approval === 'PENDING'" class="alert alert-info">
        {{
          manager
            ? 'Проверьте состав и стоимость закупки перед решением.'
            : 'Ожидаем решение руководителя.'
        }}
      </p>
      <p v-else-if="row.approval === 'APPROVED'">Решение руководителя — согласовано</p>
      <p v-else-if="row.approval === 'REJECTED'">Решение руководителя — отклонено</p>
      <p v-if="row.receivedAt">Остатки обновлены {{ formatDateTime(row.receivedAt) }}</p>
      <div class="row">
        <template v-if="manager && row.approval === 'PENDING'">
          <button class="btn btn-primary" :disabled="busy" @click="act('APPROVED')">
            Согласовать
          </button>
          <button class="btn btn-danger" :disabled="busy" @click="act('REJECTED')">
            Отклонить
          </button>
        </template>
        <template v-if="!manager">
          <button
            v-if="row.status === 'DRAFT'"
            class="btn btn-primary"
            :disabled="busy"
            @click="act('CREATED')"
          >
            {{ access.manager ? 'Отправить на согласование' : 'Создать заявку' }}
          </button>
          <button
            v-if="row.status === 'CREATED' && (!access.manager || row.approval === 'APPROVED')"
            class="btn btn-primary"
            :disabled="busy"
            @click="act('ORDERED')"
          >
            Оформить заказ
          </button>
          <button
            v-if="row.status === 'ORDERED'"
            class="btn btn-primary"
            :disabled="busy"
            @click="act('RECEIVED')"
          >
            Принять на склад
          </button>
          <button
            v-if="['DRAFT', 'CREATED', 'ORDERED'].includes(row.status)"
            class="btn btn-danger"
            :disabled="busy"
            @click="act('CANCELLED')"
          >
            Отменить заявку
          </button>
        </template>
        <button class="btn" :disabled="busy" @click="load">Обновить</button>
      </div>
    </section>
  </template>
</template>
<style scoped>
.total {
  text-align: right;
  font-size: 18px;
  margin-bottom: 0;
}
h1 {
  margin-top: 16px;
}
</style>
