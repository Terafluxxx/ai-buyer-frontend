import http from './http'

export async function getDashboard({ signal }) {
  const { data } = await http.get('/dashboard', { signal })
  return data
}

export async function getRecommendations({ signal, ...params }) {
  const { data } = await http.get('/recommendations', { params, signal })
  return data
}
