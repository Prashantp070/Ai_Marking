import axios from 'axios'

export const enterpriseApi = axios.create({
  baseURL: '/api',
})

enterpriseApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})




