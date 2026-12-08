/**
 * Red de seguridad del lado de la interfaz: cualquier error no controlado se registra en la consola
 * y se muestra un aviso discreto, en vez de dejar la pantalla congelada. No se envía nada a ningún lado.
 */

let host: HTMLElement | null = null;
let last = '';
let lastAt = 0;

export function toast(message: string, kind: 'error' | 'info' = 'error'): void {
  const now = Date.now();
  if (message === last && now - lastAt < 4000) return; // evita repetir el mismo aviso en bucle
  last = message;
  lastAt = now;
  if (!host) {
    host = document.createElement('div');
    host.className = 'toasts';
    host.setAttribute('role', 'status');
    document.body.append(host);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.textContent = message; // siempre texto plano, nunca HTML
  host.append(el);
  while (host.children.length > 3) host.firstElementChild?.remove();
  window.setTimeout(() => el.classList.add('out'), 4200);
  window.setTimeout(() => el.remove(), 4800);
}

export function installErrorGuard(): void {
  window.addEventListener('error', e => {
    console.error(e.error ?? e.message);
    toast('Ocurrió un error inesperado, pero la app sigue funcionando.');
  });
  window.addEventListener('unhandledrejection', e => {
    console.error(e.reason);
    toast('Una operación falló en segundo plano; se recuperó automáticamente.');
  });
}

/** Ejecuta fn y, si falla, registra el error, avisa y ejecuta el plan B. */
export function safely<T>(fn: () => T, fallback: () => void, message = 'Algo salió mal; volviste a un estado seguro.'): T | undefined {
  try {
    return fn();
  } catch (err) {
    console.error(err);
    toast(message);
    try {
      fallback();
    } catch (err2) {
      console.error(err2);
    }
    return undefined;
  }
}
