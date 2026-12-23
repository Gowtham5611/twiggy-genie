import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'https://twiggy-genie-theta-swart.vercel.app').replace(/\/+$/, '');
const STAGE_VUS = Number(__ENV.VUS || 200);
const STAGE_DURATION = __ENV.DURATION || '15s';

export const options = {
  scenarios: {
    public_catalog: {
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
    http_req_failed: [{ threshold: 'rate<0.02', abortOnFail: true, delayAbortEval: '5s' }],
    http_req_duration: ['p(95)<2000'],
  },
};

export default function () {
  // Strictly anonymous public catalog reads (zero Authorization, zero Cookie, zero user data).
  const rSearch = http.get(`${BASE_URL}/api/catalog/restaurants?city=Bengaluru&veg_only=true&limit=5`, {
    tags: { endpoint: 'public_search' },
  });
  check(rSearch, { 'public search 200': (r) => r.status === 200 });

  const rMenu = http.get(`${BASE_URL}/api/catalog/restaurants/R001`, {
    tags: { endpoint: 'public_menu' },
  });
  check(rMenu, { 'public menu 200': (r) => r.status === 200 });

  sleep(1);
}
