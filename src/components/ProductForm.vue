<script setup>
import { reactive, watch } from 'vue'

// Форма товара, используется и для создания, и для редактирования
const props = defineProps({
  initial: { type: Object, default: () => ({ sku: '', name: '', category: '' }) },
  submitLabel: { type: String, default: 'Сохранить' },
  loading: Boolean,
  fields: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['submit', 'cancel'])

const form = reactive({ sku: '', name: '', category: '' })

// Заполняем форму начальными значениями (и при их изменении тоже)
watch(
  () => props.initial,
  (value) => {
    form.sku = value.sku || ''
    form.name = value.name || ''
    form.category = value.category || ''
  },
  { immediate: true }
)

function onSubmit() {
  emit('submit', {
    sku: form.sku.trim(),
    name: form.name.trim(),
    // пустая категория = категории нет
    category: form.category.trim() || null,
  })
}
</script>

<template>
  <form class="row" @submit.prevent="onSubmit">
    <div class="field">
      <label for="sku">SKU</label>
      <span v-if="fields.sku" id="err-sku" class="field-error" role="alert">{{ fields.sku }}</span>
      <input
        id="sku"
        v-model="form.sku"
        :aria-invalid="!!fields.sku"
        aria-describedby="err-sku"
        required
        maxlength="100"
        placeholder="ART-001"
      />
    </div>
    <div class="field grow">
      <label for="name">Название</label>
      <span v-if="fields.name" id="err-name" class="field-error" role="alert">{{
        fields.name
      }}</span>
      <input
        id="name"
        v-model="form.name"
        :aria-invalid="!!fields.name"
        aria-describedby="err-name"
        required
        maxlength="255"
        placeholder="Название товара"
      />
    </div>
    <div class="field">
      <label for="category">Категория</label>
      <span v-if="fields.category" id="err-category" class="field-error" role="alert">{{
        fields.category
      }}</span>
      <input
        id="category"
        v-model="form.category"
        :aria-invalid="!!fields.category"
        aria-describedby="err-category"
        maxlength="255"
        placeholder="Необязательно"
      />
    </div>
    <button class="btn btn-primary" :disabled="loading">{{ submitLabel }}</button>
    <button type="button" class="btn" @click="emit('cancel')">Отмена</button>
  </form>
</template>

<style scoped>
.grow {
  flex: 1;
  min-width: 200px;
}
</style>
