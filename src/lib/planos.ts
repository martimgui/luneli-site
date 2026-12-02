// Os nomes e o texto curto de cada degrau e dos extras, como o site mostra.
// As funções e a marca "pronta"/"em breve" vêm da lista única (@pdv/core, funcoes-do-site.ts).
import type { DegrauDoSite, IdDaFuncaoDoSite, MarcaDaFuncao } from '@pdv/core'

export interface TextoDoDegrau {
  nome: string
  /** Preço mensal exibido no cartão (ex.: "R$ 99/mês"). */
  precoMensal: string
  /** Preço mensal equivalente no plano anual com 15% OFF (ex.: "R$ 84/mês"). */
  precoAnualMensal: string
  /** Nota do valor anual total / parcelamento (ex.: "R$ 1.008/ano no Pix ou até 12x"). */
  detalheAnual: string
  /** Enquanto o nome não é definitivo: um asterisco no nome (cartão e comparativo) e a nota "* Nome provisório." */
  provisorio?: boolean
  resumo: string
  /** "Tudo do X, mais:" (vazio no primeiro). */
  inclui: string | null
  /** Para quem é, em uma linha. */
  para: string
}

export const TEXTO_DOS_DEGRAUS: Record<DegrauDoSite, TextoDoDegrau> = {
  essencial: { nome: 'Essencial', precoMensal: 'R$ 99/mês', precoAnualMensal: 'R$ 84/mês', detalheAnual: 'R$ 1.008/ano (Pix ou até 12x)', resumo: 'Balcão e delivery, do telefone ao fechamento do caixa.', inclui: null, para: 'Para o delivery e o balcão, com comanda impressa por setor pelo Luneli Caixa.' },
  delivery_completo: { nome: 'Entrega', precoMensal: 'R$ 149/mês', precoAnualMensal: 'R$ 127/mês', detalheAnual: 'R$ 1.524/ano (Pix ou até 12x)', resumo: 'Para a entrega andar sem papel.', inclui: 'Tudo do Essencial, mais:', para: 'Para quem quer a cozinha na tela e o entregador no celular.' },
  profissional: { nome: 'Completo', precoMensal: 'R$ 199/mês', precoAnualMensal: 'R$ 169/mês', detalheAnual: 'R$ 2.028/ano (Pix ou até 12x)', resumo: 'Para quem tem salão.', inclui: 'Tudo do Entrega, mais:', para: 'Para a casa com mesas, comandas e conta aberta.' },
  padaria: { nome: 'Padaria', precoMensal: 'R$ 249/mês', precoAnualMensal: 'R$ 212/mês', detalheAnual: 'R$ 2.544/ano (Pix ou até 12x)', resumo: 'Para padarias, cafeterias e balcão rápido.', inclui: 'Tudo do Completo, mais:', para: 'Para quem bipa código de barras, lê etiqueta de balança, vende por peso e gira fichas no caixa.' },
  empresarial: { nome: 'Rede', precoMensal: 'R$ 399/mês', precoAnualMensal: 'R$ 339/mês', detalheAnual: 'R$ 4.068/ano (Pix ou até 12x)', resumo: 'Para quem tem mais de uma unidade.', inclui: 'Tudo do Padaria, mais:', para: 'Para a rede, com os números de todas as casas juntos.' },
}

/**
 * O guia acima dos cartões: qual degrau serve a cada casa, sem destacar nenhum.
 */
export const GUIA_DOS_DEGRAUS: readonly { quando: string; degrau: DegrauDoSite }[] = [
  { quando: 'Só delivery e balcão', degrau: 'essencial' },
  { quando: 'Quer a cozinha na tela e o entregador no celular', degrau: 'delivery_completo' },
  { quando: 'Tem salão com mesas', degrau: 'profissional' },
  { quando: 'Padaria, cafeteria ou balcão com código de barras e peso', degrau: 'padaria' },
  { quando: 'Tem duas ou mais unidades na mesma rede', degrau: 'empresarial' },
]

/**
 * O que cada cartão de plano mostra (no máximo quatro funções próprias do degrau); o resto fica no comparativo.
 * Só os ids da lista única: uma função que sair de lá quebra o build, nunca o site.
 */
export const DESTAQUES_DO_DEGRAU: Record<DegrauDoSite, readonly IdDaFuncaoDoSite[]> = {
  essencial: ['balcao_e_delivery', 'cliente_pelo_telefone', 'comanda_por_setor', 'varios_caixas'],
  delivery_completo: ['aplicativo_do_entregador', 'tela_da_cozinha'],
  profissional: ['mesas', 'garcom_no_celular', 'dividir_por_item'],
  padaria: ['codigo_de_barras', 'etiqueta_balanca', 'venda_por_peso', 'fichas_rapidas'],
  empresarial: ['varias_unidades', 'painel_consolidado'],
}

export const SITUACAO_DO_DEGRAU = {
  pronto: 'Disponível',
  // decisão de gosto pendente com o Gui: "Disponível, sem a impressão" ou "Parte em breve"
  pronto_sem_papel: 'Disponível, sem a impressão',
  em_parte: 'Parte em breve',
  em_breve: 'Em breve',
} as const

/** A linha do rodapé. */
export const AVISO_DE_EXEMPLO = 'Valores de referência até o lançamento · 1º mês grátis, sem cartão.'

/** O texto de cada marca da lista única: o terceiro estado diz por inteiro de onde vem o "em breve". */
export const TEXTO_DA_MARCA: Record<MarcaDaFuncao, string> = {
  pronta: 'Pronta',
  pronta_sem_papel: 'Pronta no sistema; o papel chega com o programa da impressora (em breve)',
  em_breve: 'Em breve',
}
/** A forma curta, para os cartões e as abas do celular. */
export const TEXTO_CURTO_DA_MARCA: Record<MarcaDaFuncao, string> = {
  pronta: 'Pronta',
  pronta_sem_papel: 'Papel em breve',
  em_breve: 'Em breve',
}

/** O que o cartão dizia no lugar do preço; hoje a nota única abaixo dos cartões (notaDosPrecos) diz isso uma vez só. */
export const PRECO_EM_DEFINICAO = 'Preço em definição'

/**
 * A nota única abaixo dos cartões: os preços em definição, o primeiro mês sem cobrança e, para cada degrau que
 * ainda não tem nenhuma função pronta (hoje só o Empresarial), que ele entra quando elas estiverem prontas.
 */
export function notaDosPrecos(degrausEmBreve: readonly string[]): string {
  const base = 'Valores mensais de referência (sujeitos a confirmação no lançamento). O primeiro mês não é cobrado e não pede cartão'
  if (degrausEmBreve.length === 0) return `${base}.`
  const nomes = degrausEmBreve.map((nome) => `o ${nome}`)
  if (nomes.length === 1) return `${base}; ${nomes[0]} entra quando as funções dele estiverem prontas.`
  const quem = `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
  return `${base}; ${quem} entram quando as funções deles estiverem prontas.`
}
