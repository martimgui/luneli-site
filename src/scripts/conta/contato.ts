import { lerTokenTurnstile, reiniciarTurnstile } from '../../lib/turnstile'
import { Formulario } from './formulario'

const CAMPOS = ['nome', 'email', 'estabelecimento', 'mensagem'] as const
type Campo = (typeof CAMPOS)[number]
const form = new Formulario<Campo>('form-contato', CAMPOS)

function conferir(): Partial<Record<Campo, string>> {
  const erros: Partial<Record<Campo, string>> = {}
  if (form.valor('nome').trim() === '') erros.nome = 'Informe o seu nome.'
  const email = form.valor('email').trim()
  if (email === '') erros.email = 'Informe o e-mail.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) erros.email = 'Confira o e-mail.'
  if (form.valor('mensagem').trim() === '') erros.mensagem = 'Escreva sua mensagem.'
  return erros
}

form.form.addEventListener('submit', (evento) => {
  evento.preventDefault()
  if (form.botao.disabled) return
  form.geral(null)

  const erros = conferir()
  if (form.mostrarErros(erros)) return

  const turnstile = lerTokenTurnstile(form.form)
  if (turnstile.ativo && !turnstile.token) {
    form.geral('Confirme a verificação de segurança antes de enviar.')
    return
  }

  const nome = form.valor('nome').trim()
  const email = form.valor('email').trim()
  const estabelecimento = form.valor('estabelecimento').trim()
  const mensagem = form.valor('mensagem').trim()

  const assunto = estabelecimento ? `Contato Luneli — ${estabelecimento}` : `Contato Luneli — ${nome}`
  const corpo = [
    `Nome: ${nome}`,
    `E-mail: ${email}`,
    estabelecimento ? `Estabelecimento: ${estabelecimento}` : null,
    '',
    mensagem,
  ]
    .filter((linha): linha is string => linha !== null)
    .join('\n')

  const mailto = `mailto:suporte@luneli.com.br?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`
  location.href = mailto
  form.geral('Seu aplicativo de e-mail foi aberto com a mensagem pronta para suporte@luneli.com.br.', 'ok')
  reiniciarTurnstile(form.form)
})
