export const statuses = {
  DRAFT: 'Черновик',
  CREATED: 'Создана',
  ORDERED: 'Заказана',
  RECEIVED: 'Получена',
  CANCELLED: 'Отменена',
}
export function stateLabel(row) {
  if (row.approval === 'REJECTED') return 'Отклонена'
  if (row.status === 'CREATED' && row.approval === 'PENDING') return 'На согласовании'
  if (row.status === 'CREATED' && row.approval === 'APPROVED') return 'Согласована'
  return statuses[row.status]
}
export const byId = (list) => Object.fromEntries(list.map((item) => [item.id, item.name]))
