// A guarda de "Minha conta": só o dono, com a sessão aberta.
import { api, mensagemDoErro } from '../../lib/api'
import { avisar, elemento } from './formulario'
import { irParaEntrar, sessaoAtual } from './sessao'
import type { Sessao } from './sessao'

export const SO_O_DONO = 'Só o dono gerencia a assinatura.'

/** Mostra um erro no lugar do conteúdo. */
export function erroDaArea(texto: string): void {
  elemento('conta-carregando').hidden = true
  elemento('conta-conteudo').hidden = true
  const alvo = elemento('conta-erro')
  avisar(alvo, texto)
  if (!alvo.querySelector('.btn-tentar-novamente')) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'btn dois btn-tentar-novamente'
    btn.style.marginTop = '12px'
    btn.textContent = 'Tentar novamente'
    btn.addEventListener('click', () => location.reload())
    alvo.append(document.createElement('br'), btn)
  }
}

/** Esconde o "Carregando…" e mostra o conteúdo. */
export function mostrarArea(): void {
  elemento('conta-carregando').hidden = true
  elemento('conta-conteudo').hidden = false
}

const ROTAS_SO_COM_LOJA = [
  '/minha-conta/',
  '/restaurante',
  '/cardapio',
  '/clientes',
  '/funcionarios',
  '/relatorios',
  '/configuracoes',
  '/pedido',
  '/minha-conta/equipe/',
  '/minha-conta/empresa/',
  '/minha-conta/plano/',
  '/minha-conta/cancelar/',
]

/** Mostra ou oculta as abas que só existem quando o usuário já tem/abriu um restaurante. */
export function ajustarMenuLoja(temLoja: boolean): void {
  for (const a of document.querySelectorAll<HTMLAnchorElement>('.conta-menu a')) {
    const href = a.getAttribute('href') ?? ''
    if (ROTAS_SO_COM_LOJA.includes(href) && a.parentElement) {
      a.parentElement.hidden = !temLoja
    }
  }
}

/** Liga o botão Sair da barra lateral sem duplicar listener. */
export function ligarBotaoSair(): void {
  const btn = document.getElementById('sair')
  if (!btn || btn.dataset.ligado === '1') return
  btn.dataset.ligado = '1'
  btn.addEventListener('click', async () => {
    try {
      await api().auth.sair.mutate()
    } catch {
      // Sem sessão para encerrar: o resultado é o mesmo.
    }
    location.assign('/entrar/')
  })
}

/**
 * A sessão do dono, ou nulo (e a página já foi levada a /entrar ou mostra o aviso).
 */
export async function exigirDono(): Promise<Sessao | null> {
  ligarBotaoSair()
  let sessao: Sessao | null
  try {
    sessao = await sessaoAtual()
  } catch (erro) {
    erroDaArea(mensagemDoErro(erro))
    return null
  }
  if (sessao === null) {
    try {
      const portal = await api().conta.portal.query()
      if (portal.logado) {
        ajustarMenuLoja(portal.restaurantes.length > 0)
        elemento('quem').textContent = portal.pessoa.nome ?? portal.pessoa.email ?? 'Sua conta'
        erroDaArea('Você ainda não entrou em nenhum restaurante. Crie ou acesse sua loja na aba Portal / Lojas.')
        return null
      }
    } catch {
      // Segue para o redirecionamento de login abaixo.
    }
    irParaEntrar()
    return null
  }
  ajustarMenuLoja(true)
  elemento('quem').textContent = `${sessao.funcionario.nome} · ${sessao.restaurante.nome}`
  if (!sessao.funcionario.ehDono) {
    erroDaArea(SO_O_DONO)
    return null
  }
  if (sessao.precisaTrocarSenha) {
    erroDaArea('Por segurança, crie uma senha nova antes de continuar. Peça o link em "Esqueci a senha", na tela de entrar.')
    return null
  }
  return sessao
}
