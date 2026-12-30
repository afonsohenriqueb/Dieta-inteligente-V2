import type { PlannedDay } from './mealPlanner'

export type Profile = {
  displayName: string
  age?: number
  heightCm?: number
  weightKg?: number
  sex?: 'feminino' | 'masculino'
  activityLevel?: 'sedentario' | 'leve' | 'moderado' | 'alto' | 'muito-alto'
  goal?: 'equilibrio' | 'emagrecimento' | 'ganho-massa'
  mealsPerDay: 3 | 4 | 5
}
export type DietPlan = {
  id: string
  createdAt: string
  title: string
  notes: string
  mealsPerDay?: 3 | 4 | 5
  menu?: PlannedDay[] | null
}

// Não prescrevemos metas calóricas. A avaliação individual depende de contexto clínico
// e deve ser feita por nutricionista ou médico quando apropriado.
export function validateProfile(p: Profile): string[] {
  const errors: string[] = []
  if (!p.displayName.trim()) errors.push('Informe seu nome.')
  if (![3,4,5].includes(p.mealsPerDay)) errors.push('Escolha 3, 4 ou 5 refeições.')
  if (p.heightCm && (p.heightCm < 100 || p.heightCm > 250)) errors.push('Altura fora do intervalo aceito.')
  if (p.weightKg && (p.weightKg < 25 || p.weightKg > 350)) errors.push('Peso fora do intervalo aceito.')
  return errors
}


export type BodyMetrics = {
  bmi: number
  bmiCategory: 'baixo-peso' | 'adequado' | 'sobrepeso' | 'obesidade'
  bmrKcal: number
  estimatedDailyEnergyKcal: number
}

const activityFactors: Record<NonNullable<Profile['activityLevel']>, number> = {
  sedentario: 1.2,
  leve: 1.375,
  moderado: 1.55,
  alto: 1.725,
  'muito-alto': 1.9,
}

/**
 * Estimativas para adultos usando IMC e equação de Mifflin-St Jeor.
 * Não são diagnóstico nem prescrição calórica individual.
 */
export function calculateBodyMetrics(profile: Profile): BodyMetrics | null {
  const { age, heightCm, weightKg, sex } = profile
  if (
    typeof age !== 'number' || age < 18 || age > 100 ||
    typeof heightCm !== 'number' || heightCm < 100 || heightCm > 250 ||
    typeof weightKg !== 'number' || weightKg < 25 || weightKg > 350 ||
    !sex
  ) return null

  const heightM = heightCm / 100
  const bmi = weightKg / (heightM * heightM)
  const bmrKcal = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'masculino' ? 5 : -161)
  const factor = profile.activityLevel ? activityFactors[profile.activityLevel] : 1.2
  const bmiCategory = bmi < 18.5 ? 'baixo-peso' : bmi < 25 ? 'adequado' : bmi < 30 ? 'sobrepeso' : 'obesidade'

  return {
    bmi: Math.round(bmi * 10) / 10,
    bmiCategory,
    bmrKcal: Math.round(bmrKcal),
    estimatedDailyEnergyKcal: Math.round(bmrKcal * factor),
  }
}
