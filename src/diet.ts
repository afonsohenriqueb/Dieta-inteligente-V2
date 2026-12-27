import type { PlannedDay } from './mealPlanner'

export type Profile = {
  displayName: string
  age?: number
  heightCm?: number
  weightKg?: number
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
