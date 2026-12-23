import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'https://twiggy-genie-theta-swart.vercel.app').replace(/\/+$/, '');

// Small-scale LLM chat smoke test (2 VUs, 1 iteration each) so free-tier RPM is respected.
export const options = {
  vus: 2,
  iterations: 2,
  thresholds: {
    http_req_failed: ['rate<0.5'],
  },
};

export function setup() {
  const res = http.post(
    `${BASE_URL}/api/eval/token`,
    JSON.stringify({ diet: 'veg', allergens: [], city: 'Bengaluru' }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  return { token: res.json('token') };
}

export default function (data) {
  const res = http.post(
    `${BASE_URL}/api/chat`,
    JSON.stringify({ message: 'something nice' }),
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${data.token}`,
      },
      timeout: '40s',
    },
  );
  check(res, {
    'chat 200 or graceful 429/503': (r) => [200, 429, 503].includes(r.status),
  });
  sleep(2);
}

export function teardown(data) {
  if (data?.token) {
    http.post(`${BASE_URL}/api/auth/logout`, null, {
      headers: { Authorization: `Bearer ${data.token}` },
    });
  }
}
