export async function lifeRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/life-code/${path}`, { cache: 'no-store', ...options });
  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) {
    throw new Error(typeof body?.error === 'string' ? body.error : 'No se pudo conectar con el diario.');
  }
  return body as T;
}
export const lifePost = <T>(path: string, data: object) => lifeRequest<T>(path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
});
export const requestError = (cause: unknown) => cause instanceof Error ? cause.message : 'No se pudo completar la acción.';
