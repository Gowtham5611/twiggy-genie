import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'https://twiggy-genie-theta-swart.vercel.app').replace(/\/+$/, '');
const STAGE_VUS = Number(__ENV.VUS || 50);
const STAGE_DURATION = __ENV.DURATION || '15s';

export const options = {
  scenarios: {
    commerce_reads: {
      executor: 'ramping-vus',
      startVUs: 1,
      stages: [
        { duration: '5s', target: STAGE_VUS },
        { duration: STAGE_DURATION, target: STAGE_VUS },
        { duration: '5s', target: 0 },
      ],
      gracefulRampDown: '5s',
    },
  },
  thresholds: {
    // Stop immediately if error rate exceeds 2% to protect free-tier quotas.
    http_req_failed: [{ threshold: 'rate<0.02', abortOnFail: true, delayAbortEval: '5s' }],
    http_req_duration: ['p(95)<2000'],
  },
};

export function setup() {
  const res = http.post(
    `${BASE_URL}/api/eval/token`,
    JSON.stringify({ diet: 'veg', allergens: ['peanut'], city: 'Bengaluru', budget: 500 }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(res, { 'eval token created': (r) => r.status === 201 });
  return { token: res.json('token') };
}

export default function (data) {
  const headers = { Authorization: `Bearer ${data.token}` };

  // Zero LLM calls: search, menu, and cart read only.
  const rSearch = http.get(`${BASE_URL}/api/restaurants?city=Bengaluru&veg_only=true&limit=5`, {
    headers,
    tags: { endpoint: 'search' },
  });
  check(rSearch, { 'search 200': (r) => r.status === 200 });

  const rMenu = http.get(`${BASE_URL}/api/restaurants/R001`, {
    headers,
    tags: { endpoint: 'menu' },
  });
  check(rMenu, { 'menu 200': (r) => r.status === 200 });

  const rCart = http.get(`${BASE_URL}/api/cart`, {
    headers,
    tags: { endpoint: 'cart' },
  });
  check(rCart, { 'cart 200': (r) => r.status === 200 });

  sleep(1);
}

export function teardown(data) {
  if (data?.token) {
    http.post(`${BASE_URL}/api/auth/logout`, null, {
      headers: { Authorization: `Bearer ${data.token}` },
    });
  }
}
