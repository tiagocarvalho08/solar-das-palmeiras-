import http from 'k6/http';
import { check, sleep } from 'k6';

// Configuração da Carga para o Teste de Frontend (Anti-Cache)
export const options = {
  stages: [
    { duration: '10s', target: 30 },  // Sobe para 30 VUs
    { duration: '30s', target: 30 },  // Mantém
    { duration: '10s', target: 0 },   // Desce
  ],
  thresholds: {
    // Como é apenas servir HTML estático, o tempo de resposta deve ser curtíssimo
    http_req_duration: ['p(95)<500'], 
  },
};

const FRONTEND_URL = 'http://[::1]:5173'; // Altere para a URL de produção quando for testar o ambiente real

export default function () {
  // CACHE-BUSTER: Cria um ID único para CADA requisição usando o Usuário Virtual (VU), 
  // a Iteração (ITER) e um número aleatório. 
  // Isso impede que qualquer camada da internet (Vite, Nginx, Cloudflare) entregue cache.
  const cacheBuster = `cb_${__VU}_${__ITER}_${Math.random().toString(36).substring(7)}`;
  
  // Realiza a requisição simulando a abertura da tela de registro sem usar cache
  const resFrontend = http.get(`${FRONTEND_URL}/register?v=${cacheBuster}`);
  
  check(resFrontend, {
    'Frontend carregou a tela sem cache (Status 200)': (r) => r.status === 200,
  });

  // Uma pequena pausa para não dar DDoS na sua placa de rede local e focar na métrica de resposta
  sleep(1);
}
