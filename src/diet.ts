import type { PlannedDay } from './mealPlanner'

export type Goal = 'emagrecimento' | 'equilibrio' | 'ganho-massa'
export type ActivityLevel = 'sedentario' | 'leve' | 'moderado' | 'alto' | 'muito-alto'
export type SexForEquation = 'feminino' | 'masculino'
export type Profile = {
  displayName: string
  age?: number
  heightCm?: number
  weightKg?: number
  targetWeightKg?: number
  sex?: SexForEquation
  activityLevel?: ActivityLevel
  goal?: Goal
  mealsPerDay: 3 | 4 | 5
}
export type WeightEntry = { id: string; weightKg: number; measuredAt: string; createdAt?: unknown }
export type DietPlan = { id: string; createdAt: string; title: string; notes: string; mealsPerDay?: 3 | 4 | 5; menu?: PlannedDay[] | null }
export type EnergyEstimate = { bmi: number; bmiLabel: string; bmr: number; tdee: number; targetCalories: number; adjustment: number }

export function validateProfile(p: Profile): string[] {
  const errors: string[] = []
  if (!p.displayName.trim()) errors.push('Informe seu nome.')
  if (![3,4,5].includes(p.mealsPerDay)) errors.push('Escolha 3, 4 ou 5 refeições.')
  if (p.age !== undefined && (!Number.isFinite(p.age) || p.age < 18 || p.age > 100)) errors.push('Para esta estimativa, informe uma idade entre 18 e 100 anos.')
  if (p.heightCm !== undefined && (!Number.isFinite(p.heightCm) || p.heightCm < 100 || p.heightCm > 250)) errors.push('Altura fora do intervalo aceito.')
  if (p.weightKg !== undefined && (!Number.isFinite(p.weightKg) || p.weightKg < 25 || p.weightKg > 350)) errors.push('Peso fora do intervalo aceito.')
  if (p.targetWeightKg !== undefined && (!Number.isFinite(p.targetWeightKg) || p.targetWeightKg < 25 || p.targetWeightKg > 350)) errors.push('Peso desejado fora do intervalo aceito.')
  return errors
}

export function calculateEnergy(p: Profile): EnergyEstimate | null {
  if (!p.age || !p.heightCm || !p.weightKg || !p.sex || !p.activityLevel) return null
  const bmi = p.weightKg / ((p.heightCm / 100) ** 2)
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'masculino' ? 5 : -161)
  const factors: Record<ActivityLevel, number> = { sedentario: 1.2, leve: 1.375, moderado: 1.55, alto: 1.725, 'muito-alto': 1.9 }
  const tdee = bmr * factors[p.activityLevel]
  // Estimativa conservadora; déficit/superávit não é prescrição clínica.
  const adjustment = p.goal === 'emagrecimento' ? -300 : p.goal === 'ganho-massa' ? 200 : 0
  const targetCalories = Math.round((tdee + adjustment) / 50) * 50
  const bmiLabel = bmi < 18.5 ? 'Abaixo da faixa de referência' : bmi < 25 ? 'Faixa de referência' : bmi < 30 ? 'Acima da faixa de referência' : 'Faixa elevada'
  return { bmi, bmiLabel, bmr, tdee, targetCalories, adjustment }
}

export function periodStart(period: 'daily' | 'weekly' | 'monthly' | 'quarterly', now = new Date()): Date {
  const d = new Date(now)
  if (period === 'daily') d.setHours(0,0,0,0)
  if (period === 'weekly') { d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); d.setHours(0,0,0,0) }
  if (period === 'monthly') d.setDate(1)
  if (period === 'quarterly') { d.setMonth(Math.floor(d.getMonth()/3)*3,1); d.setHours(0,0,0,0) }
  return d
}
