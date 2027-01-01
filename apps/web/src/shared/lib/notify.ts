export function notify(message: string, kind: 'success' | 'error' | 'info' = 'success') {
  window.dispatchEvent(new CustomEvent('mocMessage', { detail: { message, kind } }));
}
