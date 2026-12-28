import api, { publicApi } from './api';
import { useAuth } from '../store/authStore';
export async function login(username, password) {
  const { data } = await publicApi.post('auth/login/', { username, password });
  useAuth.getState().tokens(data.access, data.refresh);
  try {
    const { data: user } = await api.get('auth/me/');
    useAuth.getState().setUser(user);
    return user;
  }
  catch (e) {
    useAuth.getState().clear();
    throw e;
  }
}
export async function restore() {
  if (!useAuth.getState().access) {
    useAuth.getState().finish();
    return;
  }
  try {
    const { data } = await api.get('auth/me/');
    useAuth.getState().setUser(data);
  }
  catch (e) {
    if ([401, 403].includes(e.response?.status))
      useAuth.getState().clear();
    else
      throw e;
  }
}
