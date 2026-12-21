import http from './http'
import { withoutEmpty } from '../utils/params'

const body = (response) => response.data
export const getRoute = () => http.get('/purchase-routes/current').then(body)
export const getPurchases = (params) =>
  http.get('/purchases', { params: withoutEmpty(params) }).then(body)
export const getPurchase = (id) => http.get('/purchases/' + id).then(body)
export const getSuppliers = (params) => http.get('/suppliers', { params }).then(body)
export const getOffers = (id, params) =>
  http.get('/products/' + id + '/suppliers', { params }).then(body)
export const getRecommendation = (id) => http.get('/recommendations/' + id).then(body)
export const createDraft = (input, key) =>
  http.post('/purchases', input, { headers: { 'Idempotency-Key': key } }).then(body)
export const transition = (row, status) =>
  http.patch('/purchases/' + row.id + '/status', { status, version: row.version }).then(body)
export const decide = (row, decision) =>
  http.patch('/purchases/' + row.id + '/approval', { decision, version: row.version }).then(body)
export const inbox = () => http.get('/notifications').then(body)
export const markRead = (id) => http.patch('/notifications/' + id, { read: true }).then(body)
