// Leitura e reset opcionais do widget Cloudflare Turnstile em formulários públicos.

declare global {
  interface Window {
    turnstile?: {
      reset: (container?: HTMLElement | string) => void
    }
  }
}

export function lerTokenTurnstile(form: HTMLFormElement): { ativo: boolean; token: string | null } {
  const widget = form.querySelector<HTMLElement>('.cf-turnstile')
  if (!widget) return { ativo: false, token: null }
  const campo = form.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]')
  const token = campo?.value.trim() || null
  return { ativo: true, token }
}

export function reiniciarTurnstile(form: HTMLFormElement): void {
  const widget = form.querySelector<HTMLElement>('.cf-turnstile')
  if (!widget || !window.turnstile) return
  try {
    window.turnstile.reset(widget)
  } catch {
    // ignora caso o widget ainda não tenha sido montado
  }
}
