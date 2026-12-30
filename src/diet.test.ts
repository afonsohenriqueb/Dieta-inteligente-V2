import { describe, expect, it } from 'vitest'
import { calculateBodyMetrics, validateProfile } from './diet'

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


describe('estimativas de medidas corporais', () => {
  it('calcula IMC, TMB e gasto diário estimado para perfil masculino', () => {
    expect(calculateBodyMetrics({
      displayName: 'Teste', mealsPerDay: 3, age: 30, heightCm: 180, weightKg: 80,
      sex: 'masculino', activityLevel: 'moderado',
    })).toEqual({
      bmi: 24.7,
      bmiCategory: 'adequado',
      bmrKcal: 1780,
      estimatedDailyEnergyKcal: 2759,
    })
  })

  it('calcula TMB feminina e usa fator sedentário quando atividade não foi informada', () => {
    const result = calculateBodyMetrics({
      displayName: 'Teste', mealsPerDay: 3, age: 30, heightCm: 165, weightKg: 60,
      sex: 'feminino',
    })
    expect(result?.bmrKcal).toBe(1320)
    expect(result?.estimatedDailyEnergyKcal).toBe(1584)
  })

  it('não calcula com dados ausentes ou fora dos limites', () => {
    expect(calculateBodyMetrics({ displayName: 'Teste', mealsPerDay: 3 })).toBeNull()
    expect(calculateBodyMetrics({
      displayName: 'Teste', mealsPerDay: 3, age: 17, heightCm: 165, weightKg: 60, sex: 'feminino',
    })).toBeNull()
  })
})
