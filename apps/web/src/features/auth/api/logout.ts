import { messageFor } from '@/shared/api/error';
import { post } from '@/shared/api/http';
import { cache, resetPrivateData } from '@/shared/api/query-client';
import { notify } from '@/shared/lib/notify';

export async function logout(invite?: string) {
  try {
    await post('auth/logout');
  } catch (error) {
    notify(messageFor(error), 'error');
    return;
  }
  sessionStorage.setItem('moc-logout', '1');
  resetPrivateData();
  localStorage.setItem('moc-auth', String(Date.now()));
  cache.clear();
  if (invite) {
    // A fragment-only navigation at / would leave the signed-in React tree mounted.
    history.replaceState(null, '', '/#invite=' + encodeURIComponent(invite));
    location.reload();
  } else location.replace('/');
}
