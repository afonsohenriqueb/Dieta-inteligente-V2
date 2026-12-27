import { describe, expect, it } from 'vitest'
import { validateProfile } from './diet'

describe('validação do perfil', () => {
  it('aceita um perfil básico válido', () => {
    expect(validateProfile({ displayName: 'Afonso', mealsPerDay: 3, goal: 'equilibrio' })).toEqual([])
  })

  it('exige nome e quantidade permitida de refeições', () => {
    expect(validateProfile({ displayName: ' ', mealsPerDay: 6 as unknown as 3, goal: 'equilibrio' })).toEqual([
      'Informe seu nome.',
      'Escolha 3, 4 ou 5 refeições.',
    ])
  })

  it('rejeita medidas fora dos limites definidos', () => {
    expect(validateProfile({ displayName: 'Teste', mealsPerDay: 4, goal: 'equilibrio', heightCm: 80, weightKg: 500 })).toEqual([
      'Altura fora do intervalo aceito.',
      'Peso fora do intervalo aceito.',
    ])
  })
})
