import axios from 'axios';

const BASE_URL = '/api';

const http = axios.create({
    baseURL: BASE_URL,
    timeout: 10000,
});

export const api = {
    async getStats() {
        const { data } = await http.get('/stats');
        return data.stats;
    },

    async getCalls() {
        const { data } = await http.get('/calls');
        return data.calls;
    },

    async getConfig() {
        const { data } = await http.get('/config');
        return data.config;
    },

    async saveConfig(config) {
        const { data } = await http.post('/config', config);
        return data.config;
    },

    async initiateCall(to) {
        const { data } = await http.post('/call/initiate', { to });
        return data;
    },
};
