import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8081',
});

// Interceptor de Requisição (Envia o token)
api.interceptors.request.use(async (config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor de Resposta (Limpa sessão em 401 e propaga erros estruturados)
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      const status = error.response.status;

      // 401: Token inválido ou expirado
      if (status === 401) {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('papel_usuario');
        window.location.href = '/login';
      }

      console.error('Erro na API:', error.response.status, error.response.data);
    } else {
      console.error('Erro de conexão com o servidor:', error.message);
    }

    return Promise.reject(error);
  }
);

export default api;