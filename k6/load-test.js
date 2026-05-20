import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 25,
  iterations: 5200,
  thresholds: {
    http_req_failed: ['rate<0.25'],
    http_req_duration: ['p(95)<1500'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const EMAIL = `hackathon-${Date.now()}@example.com`;
const PASSWORD = 'secret123';

export function setup() {
  http.post(`${BASE_URL}/api/auth/register`, JSON.stringify({ email: EMAIL, password: PASSWORD }), {
    headers: { 'Content-Type': 'application/json' },
  });
  const login = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email: EMAIL, password: PASSWORD }), {
    headers: { 'Content-Type': 'application/json' },
  });
  return { token: login.json('token') };
}

export default function (data) {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${data.token}`,
  };

  const product = {
    name: `Product ${__ITER}`,
    price: 99.99,
    quantity: __ITER % 50,
  };

  const created = http.post(`${BASE_URL}/api/products`, JSON.stringify(product), { headers });
  check(created, { 'product created': (r) => r.status === 201 });

  http.get(`${BASE_URL}/api/products?page=0&size=20&name=Product`, { headers });

  const order = {
    customerName: `Customer ${__VU}`,
    totalAmount: 199.99,
    status: __ITER % 2 === 0 ? 'PAID' : 'PENDING',
  };
  const orderRes = http.post(`${BASE_URL}/api/orders`, JSON.stringify(order), { headers });
  check(orderRes, { 'order created': (r) => r.status === 201 });

  http.get(`${BASE_URL}/api/orders?page=0&size=20&search=PAID`, { headers });
  http.get(`${BASE_URL}/api/anomaly?delayMs=250&errorPercent=15`);
  if (__ITER % 10 === 0) {
    http.get(`${BASE_URL}/api/anomaly/slow-query?iterations=30`);
  }
  sleep(0.1);
}
