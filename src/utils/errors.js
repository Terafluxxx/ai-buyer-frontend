// Понятные пользователю тексты для кодов ошибок backend
const MESSAGES = {
  INVALID_STATUS_TRANSITION: 'Этот переход недоступен. Обновите заявку',
  IDEMPOTENCY_KEY_REUSED: 'Запрос уже использован для другой заявки',
  BAD_REQUEST: 'Некорректный запрос',
  VALIDATION_ERROR: 'Проверьте правильность заполнения полей',
  UNAUTHORIZED: 'Нужно войти в систему',
  TOKEN_REVOKED: 'Сессия завершена, войдите снова',
  INVALID_CREDENTIALS: 'Неверный email или пароль',
  EMAIL_ALREADY_EXISTS: 'Пользователь с таким email уже зарегистрирован',
  TOO_MANY_REQUESTS: 'Слишком много попыток, подождите минуту',
  RESOURCE_NOT_FOUND: 'Запись не найдена',
  SKU_ALREADY_EXISTS: 'Товар с таким SKU уже существует',
  VERSION_CONFLICT: 'Данные уже кто-то изменил. Обновите страницу',
  RESOURCE_IN_USE: 'Нельзя удалить: у товара есть остаток или продажи',
  NUMERIC_OVERFLOW: 'Слишком большое значение',
  FORBIDDEN: 'Недостаточно прав',
  INTERNAL_ERROR: 'Внутренняя ошибка сервера',
}

// Превращает ошибку axios в строку для показа пользователю
export function errorMessage(error) {
  if (!error?.response) {
    return 'Сервер недоступен. Проверьте, что backend запущен'
  }
  const { code, detail } = error.response.data || {}
  if (error.response.status >= 500) return 'Сервис временно недоступен. Повторите попытку позже'
  if (typeof detail === 'string' && /[а-яё]/i.test(detail)) return detail
  if (MESSAGES[detail]) return MESSAGES[detail]
  return (
    MESSAGES[code] ||
    (detail ? 'Проверьте введённые данные' : error.response.data?.message) ||
    'Что-то пошло не так'
  )
}

export function fieldErrors(error) {
  const fields = {}
  for (const item of error.response?.data?.details || []) {
    fields[item.field] = /[а-яё]/i.test(item.message) ? item.message : 'Проверьте значение поля'
  }
  const code = error.response?.data?.code
  if (code === 'EMAIL_ALREADY_EXISTS') fields.email = errorMessage(error)
  if (code === 'SKU_ALREADY_EXISTS') fields.sku = errorMessage(error)
  return fields
}
