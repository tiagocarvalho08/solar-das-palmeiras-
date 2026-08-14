import http from 'k6/http';
import { sleep, check } from 'k6';

// Configuração da Carga (Arquitetura do Teste)
export const options = {
  stages: [
    { duration: '10s', target: 30 },  // Sobe rápido para 30 VUs para simular o gargalo
    { duration: '30s', target: 30 },  // Mantém 30 VUs
    { duration: '10s', target: 0 },   // Desce para 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<1500'], // Tolerância maior devido ao bcrypt
  },
};

const FRONTEND_URL = 'http://[::1]:5173';
const BACKEND_URL = 'http://localhost:3000';

// Permite escolher o modo de teste. 
// Para testar só o front, rode: k6 run -e TEST_MODE=FRONT scripts/local-load-test.js
// Para testar tudo, apenas rode: k6 run scripts/local-load-test.js
const TEST_MODE = (__ENV.TEST_MODE || 'TUDO').toUpperCase();

export default function () {
  // -------------------------------------------------------------
  // PASSO 1: Testar se "A TELA ABRE" (Sempre executa)
  // -------------------------------------------------------------
  const resFrontend = http.get(`${FRONTEND_URL}/register`);

  check(resFrontend, {
    'Frontend carregou a tela (Status 200)': (r) => r.status === 200,
  });

  // Simula o tempo do usuário preenchendo os dados
  sleep(1);

  // Se o modo for apenas FRONT, encerra a iteração por aqui.
  if (TEST_MODE === 'FRONT') {
    return;
  }

  // -------------------------------------------------------------
  // PASSO 2: O usuário digita os dados e clica em "Finalizar Cadastro"
  // -------------------------------------------------------------

  // Criamos CPF e Email únicos para não dar erro de "Usuário já existe" no banco
  const uniqueId = `${__VU}${__ITER}`;
  const mockCpf = `1234567${uniqueId}`.padStart(11, '0');

  const payload = JSON.stringify({
    email: `teste_carga_${uniqueId}@bravo.local`,
    name: `Load Test User ${uniqueId}`,
    document: mockCpf,
    documentType: "CPF",
    dateOfBirth: "1982-01-16",
    phone: "61999999999",
    sex: "Masculino",
    tshirtSize: "G",
    token: "bypass-local-test",
    cep: "71680-348",
    logradouro: "Condomínio de Carga",
    numero: "10",
    bairro: "Setor Habitacional",
    cidade: "Brasília",
    estado: "DF"
  });

  const params = {
    headers: { 'Content-Type': 'application/json' },
  };

  // Fazemos o POST direto na rota final pesada (que grava no banco de dados)
  const resBackend = http.post(`${BACKEND_URL}/api/v1/public/auto-register/complete`, payload, params);

  // LOG PARA DEPURAÇÃO
  if (resBackend.status !== 200 && resBackend.status !== 201 && __VU === 1 && __ITER === 0) {
    console.log(`\n[ERRO DO BACKEND] Status: ${resBackend.status}`);
    console.log(`[BODY]: ${resBackend.body}\n`);
  }

  check(resBackend, {
    'Cadastro Realizado no Banco (Status 200/201)': (r) => [200, 201].includes(r.status),
  });

  sleep(1);
}
