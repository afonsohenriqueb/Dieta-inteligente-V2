import { describe, expect, it } from 'vitest'
import { buildShoppingList, calculateRecipe, generateWeek } from './mealPlanner'

describe('motor de planejamento alimentar', () => {
  it('gera sete dias com a quantidade de refeições selecionada', () => {
    expect(generateWeek(3, 10)).toHaveLength(7)
    expect(generateWeek(3, 10)[0].meals).toHaveLength(3)
    expect(generateWeek(4, 10)[0].meals).toHaveLength(4)
    expect(generateWeek(5, 10)[0].meals).toHaveLength(5)
  })

  it('calcula valores nutricionais e custo não negativos', () => {
    const week = generateWeek(4, 123)
    for (const day of week) {
      expect(day.total.kcal).toBeGreaterThan(0)
      expect(day.total.protein).toBeGreaterThan(0)
      expect(day.total.fiber).toBeGreaterThanOrEqual(0)
      expect(day.total.cost).toBeGreaterThan(0)
    }
  })

  it('calcula estimativas de uma receita', () => {
    const day = generateWeek(3, 4)[0]
    const meal = day.meals[0]
    const result = calculateRecipe(meal.recipe)
    expect(result.kcal).toBeCloseTo(meal.nutrition.kcal)
    expect(result.cost).toBeCloseTo(meal.nutrition.cost)
  })

  it('consolida lista de compras para a semana', () => {
    const list = buildShoppingList(generateWeek(5, 42))
    expect(list.length).toBeGreaterThan(0)
    expect(list.every(item => item.purchaseGrams > 0 && item.estimatedCost > 0)).toBe(true)
  })
})
