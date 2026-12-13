import { create } from 'zustand'
import { io } from 'socket.io-client'
import { apiUrl, refreshAccessToken } from '@/utils/axios'

const useSocketStore = create((set, get) => ({
    socket: null,
    connect: () => {
        if (get().socket) return
        const socket = io(new URL(apiUrl, window.location.origin).origin, {
            auth: callback => callback({ accessToken: localStorage.getItem('accessToken') }),
        })

        let retried = false
        socket.on('connect', () => { retried = false })
        socket.on('connect_error', async error => {
            if (error.message !== 'Invalid access token' || retried) return
            retried = true
            try {
                await refreshAccessToken()
                if (get().socket === socket) socket.connect()
            } catch {
                console.error('Unable to refresh socket session')
            }
        })
        set({ socket })
    },
    disconnect: () => {
        get().socket?.disconnect()
        set({ socket: null })
    }
}))

export default useSocketStore
