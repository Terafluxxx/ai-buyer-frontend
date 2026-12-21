import { expect, it } from 'vitest'
import { stateLabel } from '../purchases'
import { fieldErrors, errorMessage } from '../errors'

it('отличает решение руководителя от исполнения', () => {
  expect(stateLabel({ status: 'CREATED', approval: 'PENDING' })).toBe('На согласовании')
  expect(stateLabel({ status: 'CREATED', approval: 'APPROVED' })).toBe('Согласована')
  expect(stateLabel({ status: 'CANCELLED', approval: 'REJECTED' })).toBe('Отклонена')
  expect(stateLabel({ status: 'RECEIVED', approval: 'APPROVED' })).toBe('Получена')
})
it('использует detail и показывает ошибку поля', () => {
  const problem = {
    response: {
      status: 422,
      data: {
        detail: 'Уточните количество',
        code: 'VALIDATION_ERROR',
        details: [{ field: 'quantity', message: 'Нужны две штуки' }],
      },
    },
  }
  expect(errorMessage(problem)).toBe('Уточните количество')
  expect(fieldErrors(problem).quantity).toBe('Нужны две штуки')
  problem.response.status = 500
  expect(errorMessage(problem)).toContain('Сервис')
})
