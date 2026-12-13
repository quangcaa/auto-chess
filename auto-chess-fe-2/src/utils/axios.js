import axios from 'axios'

export const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3333/api'
const api = axios.create({ baseURL: apiUrl })

// HTTP requests and socket reconnects can encounter the same expired token.
let pendingRefresh
export function refreshAccessToken() {
    const accessToken = localStorage.getItem('accessToken')
    const refreshToken = localStorage.getItem('refreshToken')
    if (pendingRefresh?.refreshToken === refreshToken) return pendingRefresh.promise

    const promise = axios.post(apiUrl + '/auth/refresh', { refreshToken }, {
        headers: { Authorization: 'Bearer ' + accessToken },
    }).then(({ data }) => {
        if (localStorage.getItem('refreshToken') !== refreshToken) {
            throw new Error('Session changed')
        }
        localStorage.setItem('accessToken', data.accessToken)
        return data.accessToken
    }).finally(() => {
        if (pendingRefresh?.promise === promise) pendingRefresh = undefined
    })
    pendingRefresh = { refreshToken, promise }
    return promise
}

api.interceptors.request.use(config => {
    const token = localStorage.getItem('accessToken')
    if (token) config.headers.Authorization = 'Bearer ' + token
    return config
})

api.interceptors.response.use(
    response => response,
    async error => {
        const request = error.config
        if (error.response?.status !== 401 || !request || request._retry) throw error
        request._retry = true
        await refreshAccessToken()
        return api(request)
    }
)

export default api
