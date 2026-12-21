<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { register } from '../api/auth'
import { saveSession } from '../stores/auth'
import { errorMessage, fieldErrors } from '../utils/errors'
import AuthCard from '../components/AuthCard.vue'

const router = useRouter()

const form = reactive({
  name: '',
  email: '',
  password: '',
  companyName: '',
})
const error = ref('')
const fields = ref({})
const loading = ref(false)

async function onSubmit() {
  fields.value = {}
  error.value = ''
  loading.value = true
  try {
    // Backend сразу создаёт компанию и пользователя и возвращает токен
    const result = await register(form)
    saveSession(result)
    router.push('/')
  } catch (e) {
    fields.value = fieldErrors(e)
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthCard title="Регистрация" subtitle="Создайте аккаунт и организацию">
    <form @submit.prevent="onSubmit">
      <p v-if="error" class="alert alert-error">{{ error }}</p>

      <div class="field">
        <span v-if="fields.name" id="err-name" class="field-error" role="alert">{{
          fields.name
        }}</span><label for="name">Ваше имя</label>
        <input
          id="name"
          v-model="form.name"
          :aria-invalid="!!fields.name"
          aria-describedby="err-name"
          required
          maxlength="255"
        />
      </div>

      <div class="field">
        <span v-if="fields.companyName" id="err-company" class="field-error" role="alert">{{
          fields.companyName
        }}</span><label for="company">Название организации</label>
        <input
          id="company"
          v-model="form.companyName"
          :aria-invalid="!!fields.companyName"
          aria-describedby="err-company"
          required
          maxlength="255"
        />
      </div>

      <div class="field">
        <span v-if="fields.email" id="err-email" class="field-error" role="alert">{{
          fields.email
        }}</span><label for="email">Email</label>
        <input
          id="email"
          v-model="form.email"
          :aria-invalid="!!fields.email"
          aria-describedby="err-email"
          type="email"
          required
          maxlength="255"
          autocomplete="email"
        />
      </div>

      <div class="field">
        <span v-if="fields.password" id="err-password" class="field-error" role="alert">{{
          fields.password
        }}</span><label for="password">Пароль (от 8 символов)</label>
        <input
          id="password"
          v-model="form.password"
          :aria-invalid="!!fields.password"
          aria-describedby="err-password"
          type="password"
          required
          minlength="8"
          maxlength="72"
          autocomplete="new-password"
        />
      </div>

      <button class="btn btn-primary full" :disabled="loading">
        {{ loading ? 'Создаём…' : 'Зарегистрироваться' }}
      </button>
    </form>

    <p class="muted switch">Уже есть аккаунт? <RouterLink to="/login">Войти</RouterLink></p>
  </AuthCard>
</template>

<style scoped>
.full {
  width: 100%;
  justify-content: center;
  margin-top: 4px;
}

.switch {
  margin: 16px 0 0;
  text-align: center;
}
</style>
