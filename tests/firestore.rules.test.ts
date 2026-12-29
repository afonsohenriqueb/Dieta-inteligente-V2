import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore'

let testEnv: RulesTestEnvironment | undefined

const validProfile = () => ({
  displayName: 'Pessoa Teste',
  mealsPerDay: 3,
  goal: 'equilibrio',
  sex: 'feminino',
  activityLevel: 'sedentario',
  updatedAt: serverTimestamp(),
})

const validWeightEntry = () => ({
  weightKg: 72.5,
  measuredAt: '2026-12-28T09:00:00.000Z',
  createdAt: serverTimestamp(),
})

const validBodyMetric = () => ({
  recordedAt: '2026-12-28T09:00:00.000Z',
  weightKg: 72.5,
  heightCm: 170,
  age: 30,
  sex: 'female',
  activity: 1.2,
  goal: 'maintain',
  calories: 1500,
  createdAt: serverTimestamp(),
})

const validMeal = (type: string) => ({
  type,
  label: type,
  recipe: {
    id: 'recipe-' + type,
    title: 'Receita de teste',
    ingredients: [{ food: 'arroz', grams: 100 }],
  },
  nutrition: { kcal: 300, protein: 10, fiber: 5, cost: 4 },
})

const validMenu = () => Array.from({ length: 7 }, (_, index) => ({
  day: index + 1,
  meals: [validMeal('breakfast'), validMeal('lunch'), validMeal('dinner')],
  total: { kcal: 900, protein: 30, fiber: 15, cost: 12 },
}))

const validDietPlan = (menu: unknown = null) => ({
  title: 'Cardápio de teste',
  notes: '',
  createdAt: '2026-12-28T09:00:00.000Z',
  createdAtServer: serverTimestamp(),
  mealsPerDay: 3,
  menu,
})

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-pratoleve-rules',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8').replace(/^\uFEFF/, '') },
  })
})

afterAll(async () => {
  await testEnv?.cleanup()
})

beforeEach(async () => {
  if (!testEnv) throw new Error('Firestore test environment was not initialized')
  await testEnv.clearFirestore()
})

describe('Firestore security rules', () => {
  it('permite ao usuário ler, criar e atualizar somente o próprio perfil', async () => {
    const db = testEnv.authenticatedContext('user-a').firestore()
    const ref = doc(db, 'users/user-a')
    await assertSucceeds(setDoc(ref, validProfile()))
    await assertSucceeds(getDoc(ref))
    await assertSucceeds(setDoc(ref, { displayName: 'Nome atualizado', updatedAt: serverTimestamp() }, { merge: true }))
  })

  it('bloqueia leitura e gravação do perfil de outra pessoa', async () => {
    const db = testEnv.authenticatedContext('user-a').firestore()
    await assertFails(getDoc(doc(db, 'users/user-b')))
    await assertFails(setDoc(doc(db, 'users/user-b'), validProfile()))
  })

  it('bloqueia acesso sem autenticação', async () => {
    const db = testEnv.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(db, 'users/user-a')))
    await assertFails(setDoc(doc(db, 'users/user-a'), validProfile()))
  })

  it('permite ao proprietário criar registros válidos de peso, medidas e cardápios', async () => {
    const db = testEnv.authenticatedContext('user-a').firestore()
    await assertSucceeds(setDoc(doc(collection(db, 'users/user-a/weightEntries')), validWeightEntry()))
    await assertSucceeds(setDoc(doc(collection(db, 'users/user-a/bodyMetrics')), validBodyMetric()))
    await assertSucceeds(setDoc(doc(collection(db, 'users/user-a/dietPlans')), validDietPlan()))
  })

  it('aceita cardápio semanal com sete dias e estrutura válida', async () => {
    const db = testEnv.authenticatedContext('user-a').firestore()
    await assertSucceeds(setDoc(doc(db, 'users/user-a/dietPlans/valid-menu'), validDietPlan(validMenu())))
  })

  it('rejeita cardápio com dia fora de ordem ou quantidade incorreta de refeições', async () => {
    const db = testEnv.authenticatedContext('user-a').firestore()
    const wrongDay = validMenu()
    wrongDay[0].day = 2
    await assertFails(setDoc(doc(db, 'users/user-a/dietPlans/wrong-day'), validDietPlan(wrongDay)))
    const badMealCount = validMenu()
    badMealCount[0].meals.pop()
    await assertFails(setDoc(doc(db, 'users/user-a/dietPlans/bad-meal-count'), validDietPlan(badMealCount)))
  })

  it('rejeita refeições e valores nutricionais com estrutura ou limites inválidos', async () => {
    const db = testEnv.authenticatedContext('user-a').firestore()
    const malformedMeal = validMenu()
    malformedMeal[0].meals[0].nutrition.kcal = '300' as unknown as number
    await assertFails(setDoc(doc(db, 'users/user-a/dietPlans/bad-nutrition'), validDietPlan(malformedMeal)))

    const extraMealField = validMenu()
    ;(extraMealField[0].meals[0] as unknown as Record<string, unknown>).admin = true
    await assertFails(setDoc(doc(db, 'users/user-a/dietPlans/extra-meal-field'), validDietPlan(extraMealField)))

    const excessiveTotal = validMenu()
    excessiveTotal[0].total.kcal = 9000
    await assertFails(setDoc(doc(db, 'users/user-a/dietPlans/excessive-total'), validDietPlan(excessiveTotal)))
  })

  it('bloqueia acesso cruzado às subcoleções', async () => {
    const db = testEnv.authenticatedContext('user-a').firestore()
    await assertFails(setDoc(doc(db, 'users/user-b/weightEntries/entry-1'), validWeightEntry()))
    await assertFails(setDoc(doc(db, 'users/user-b/bodyMetrics/metric-1'), validBodyMetric()))
    await assertFails(setDoc(doc(db, 'users/user-b/dietPlans/plan-1'), validDietPlan()))
    await assertFails(deleteDoc(doc(db, 'users/user-b/dietPlans/plan-1')))
  })

  it('rejeita perfil com campos inesperados ou valores fora dos limites', async () => {
    const db = testEnv.authenticatedContext('user-a').firestore()
    await assertFails(setDoc(doc(db, 'users/user-a'), { ...validProfile(), isAdmin: true }))
    await assertFails(setDoc(doc(db, 'users/user-a'), { ...validProfile(), age: 17 }))
  })

  it('rejeita métricas e pesagens fora dos limites permitidos', async () => {
    const db = testEnv.authenticatedContext('user-a').firestore()
    await assertFails(setDoc(doc(db, 'users/user-a/bodyMetrics/invalid'), { ...validBodyMetric(), calories: 900 }))
    await assertFails(setDoc(doc(db, 'users/user-a/weightEntries/invalid'), { ...validWeightEntry(), weightKg: 500 }))
  })

  it('permite excluir um registro próprio, mas bloqueia atualizações de histórico', async () => {
    const db = testEnv.authenticatedContext('user-a').firestore()
    const planRef = doc(db, 'users/user-a/dietPlans/own-plan')
    await assertSucceeds(setDoc(planRef, validDietPlan()))
    await assertFails(updateDoc(planRef, { title: 'Tentativa de alteração' }))
    await assertSucceeds(deleteDoc(planRef))
  })

  it('bloqueia a exclusão isolada do perfil principal para evitar subcoleções órfãs', async () => {
    const db = testEnv.authenticatedContext('user-a').firestore()
    const profileRef = doc(db, 'users/user-a')
    await assertSucceeds(setDoc(profileRef, validProfile()))
    await assertFails(deleteDoc(profileRef))
  })
})