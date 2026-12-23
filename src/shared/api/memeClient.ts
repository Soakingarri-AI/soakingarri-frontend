import axios from 'axios';
import { apiClient, getToken } from './client';
import { AUTH_ENDPOINTS, MEME_API_BASE_URL } from './endpoints';

// The meme API is its own service (memeapi.soakingarri.com) and sends no CORS
// headers, so the browser can only reach it same-origin, through a proxy that
// maps /api/memegen/* onto it: vite.config.ts in dev, the web server in prod.
//
// It signs users in with the main site's session: the access_token cookie, or
// the same Bearer token the main API takes.
export const memeClient = axios.create({
  baseURL: MEME_API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

memeClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// A 401 here may just mean the access token expired. Touching the main API
// makes apiClient rotate the token pair (or send the user to log in if the
// session is dead), then the request is tried once more with the new token.
// A second 401 is passed on to the caller to show, not treated as a logout:
// the meme API can refuse a session the main API still accepts.
memeClient.interceptors.response.use(
  (response) => {
    // A host with no /api/memegen proxy answers with the app's own index.html
    // (status 200), which would read as "no assets". Treat it as the failure it is.
    const type = String(response.headers['content-type'] ?? '');
    if (!type.includes('application/json')) {
      return Promise.reject(
        Object.assign(new Error('The meme service is not reachable from this site.'), {
          config: response.config,
          response: {
            ...response,
            status: 502,
            data: { detail: 'The meme service is not reachable from this site right now.' },
          },
        })
      );
    }
    return response;
  },
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || !original || original._retry) {
      return Promise.reject(error);
    }
    original._retry = true;
    await apiClient.get(AUTH_ENDPOINTS.ME);
    const token = getToken();
    if (token) original.headers.Authorization = `Bearer ${token}`;
    return memeClient(original);
  }
);
