export type FoodId =
  | 'arroz' | 'feijao' | 'frango' | 'carne' | 'sardinha' | 'ovo' | 'leite'
  | 'iogurte' | 'aveia' | 'pao' | 'cuscuz' | 'batata' | 'batatadoce'
  | 'abobora' | 'chuchu' | 'abobrinha' | 'cenoura' | 'repolho' | 'couve'
  | 'tomate' | 'alface' | 'oleo' | 'cafe' | 'banana' | 'laranja' | 'maca'
  | 'mamao' | 'goiaba'

export type Food = {
  name: string
  kcal: number
  protein: number
  fiber: number
  pricePerKg: number
  yield: number
  unit?: { grams: number; singular: string; plural: string }
}
export type Ingredient = { food: FoodId; grams: number }
export type Recipe = { id: string; title: string; description?: string; ingredients: Ingredient[] }
export type MealType = 'breakfast' | 'morningSnack' | 'lunch' | 'afternoonSnack' | 'dinner'
export type PlannedMeal = { type: MealType; label: string; recipe: Recipe; nutrition: Nutrition }
export type Nutrition = { kcal: number; protein: number; fiber: number; cost: number }
export type PlannedDay = { day: number; meals: PlannedMeal[]; total: Nutrition }
export type ShoppingItem = { food: FoodId; name: string; purchaseGrams: number; estimatedCost: number }

export const foods: Record<FoodId, Food> = {
  arroz: { name: 'Arroz branco cozido', kcal: 128, protein: 2.5, fiber: 1.6, pricePerKg: 5.5, yield: 2.5 },
  feijao: { name: 'Feijão carioca cozido', kcal: 76, protein: 4.8, fiber: 8.5, pricePerKg: 8, yield: 2.4 },
  frango: { name: 'Peito de frango grelhado', kcal: 159, protein: 32, fiber: 0, pricePerKg: 21, yield: .75 },
  carne: { name: 'Carne moída magra cozida', kcal: 215, protein: 30, fiber: 0, pricePerKg: 36, yield: .7 },
  sardinha: { name: 'Sardinha em lata escorrida', kcal: 208, protein: 24.6, fiber: 0, pricePerKg: 52, yield: .7 },
  ovo: { name: 'Ovo cozido', kcal: 146, protein: 13.3, fiber: 0, pricePerKg: 15, yield: .9, unit: { grams: 50, singular: 'ovo', plural: 'ovos' } },
  leite: { name: 'Leite', kcal: 35, protein: 3.4, fiber: 0, pricePerKg: 5, yield: 1 },
  iogurte: { name: 'Iogurte natural', kcal: 60, protein: 3.5, fiber: 0, pricePerKg: 12, yield: 1 },
  aveia: { name: 'Aveia em flocos', kcal: 394, protein: 13.9, fiber: 9.1, pricePerKg: 14, yield: 1 },
  pao: { name: 'Pão francês', kcal: 300, protein: 8, fiber: 2.3, pricePerKg: 16, yield: 1, unit: { grams: 50, singular: 'pão', plural: 'pães' } },
  cuscuz: { name: 'Cuscuz de milho cozido', kcal: 113, protein: 2.2, fiber: 2.1, pricePerKg: 5, yield: 2.2 },
  batata: { name: 'Batata inglesa cozida', kcal: 52, protein: 1.2, fiber: 1.3, pricePerKg: 5, yield: 1 },
  batatadoce: { name: 'Batata-doce cozida', kcal: 77, protein: .6, fiber: 2.2, pricePerKg: 5, yield: 1 },
  abobora: { name: 'Abóbora cozida', kcal: 48, protein: 1.4, fiber: 2.2, pricePerKg: 4.5, yield: .9 },
  chuchu: { name: 'Chuchu cozido', kcal: 19, protein: .4, fiber: 1, pricePerKg: 4, yield: .95 },
  abobrinha: { name: 'Abobrinha cozida', kcal: 15, protein: 1.1, fiber: 1.6, pricePerKg: 7, yield: .95 },
  cenoura: { name: 'Cenoura cozida', kcal: 30, protein: .8, fiber: 2.6, pricePerKg: 4.5, yield: .95 },
  repolho: { name: 'Repolho', kcal: 17, protein: .9, fiber: 1.9, pricePerKg: 3.5, yield: .9 },
  couve: { name: 'Couve cozida', kcal: 27, protein: 2.9, fiber: 3.1, pricePerKg: 8, yield: .8 },
  tomate: { name: 'Tomate', kcal: 15, protein: 1.1, fiber: 1.2, pricePerKg: 6, yield: .95 },
  alface: { name: 'Alface', kcal: 11, protein: 1.3, fiber: 1.8, pricePerKg: 6, yield: .85 },
  oleo: { name: 'Óleo vegetal', kcal: 884, protein: 0, fiber: 0, pricePerKg: 8, yield: 1 },
  cafe: { name: 'Café coado sem açúcar', kcal: 2, protein: .1, fiber: 0, pricePerKg: 2, yield: 1 },
  banana: { name: 'Banana', kcal: 98, protein: 1.3, fiber: 2, pricePerKg: 6, yield: .65, unit: { grams: 70, singular: 'banana', plural: 'bananas' } },
  laranja: { name: 'Laranja', kcal: 37, protein: 1, fiber: .8, pricePerKg: 4, yield: .7 },
  maca: { name: 'Maçã com casca', kcal: 56, protein: .3, fiber: 1.3, pricePerKg: 9, yield: .95 },
  mamao: { name: 'Mamão', kcal: 45, protein: .8, fiber: 1.8, pricePerKg: 6, yield: .7 },
  goiaba: { name: 'Goiaba', kcal: 54, protein: 1.1, fiber: 6.2, pricePerKg: 9, yield: .9 },
}

const recipes: Record<MealType, Recipe[]> = {
  breakfast: [
    { id: 'mingau', title: 'Mingau de aveia com banana', description: 'Cozinhe a aveia com leite e finalize com banana.', ingredients: [{food:'aveia',grams:30},{food:'leite',grams:200},{food:'banana',grams:80},{food:'cafe',grams:100}] },
    { id: 'ovo-pao', title: 'Ovo, pão e fruta', description: 'Ovo cozido, pão e uma fruta da estação.', ingredients: [{food:'ovo',grams:100},{food:'pao',grams:50},{food:'laranja',grams:130},{food:'cafe',grams:100}] },
    { id: 'cuscuz', title: 'Cuscuz com ovo', description: 'Cuscuz de milho com ovos e mamão.', ingredients: [{food:'cuscuz',grams:130},{food:'ovo',grams:100},{food:'mamao',grams:100},{food:'cafe',grams:100}] },
    { id: 'iogurte', title: 'Iogurte, aveia e goiaba', ingredients: [{food:'iogurte',grams:170},{food:'aveia',grams:25},{food:'goiaba',grams:100}] },
    { id: 'vitamina', title: 'Vitamina de mamão com aveia', ingredients: [{food:'leite',grams:250},{food:'mamao',grams:150},{food:'aveia',grams:25}] },
  ],
  morningSnack: [
    { id: 'banana-aveia', title: 'Banana com aveia', ingredients: [{food:'banana',grams:80},{food:'aveia',grams:15}] },
    { id: 'goiaba-leite', title: 'Goiaba com leite', ingredients: [{food:'goiaba',grams:100},{food:'leite',grams:150}] },
    { id: 'laranja-ovo', title: 'Laranja e ovo cozido', ingredients: [{food:'laranja',grams:130},{food:'ovo',grams:50}] },
  ],
  lunch: [
    { id: 'arroz-frango', title: 'Arroz, feijão e frango', ingredients: [{food:'arroz',grams:100},{food:'feijao',grams:100},{food:'frango',grams:100},{food:'repolho',grams:60},{food:'tomate',grams:60},{food:'cenoura',grams:60},{food:'oleo',grams:4}] },
    { id: 'carne-chuchu', title: 'Arroz, feijão e carne com chuchu', ingredients: [{food:'arroz',grams:90},{food:'feijao',grams:100},{food:'carne',grams:90},{food:'chuchu',grams:100},{food:'alface',grams:50},{food:'tomate',grams:40},{food:'oleo',grams:4}] },
    { id: 'sardinha', title: 'Arroz, feijão e sardinha', description: 'Escorra a sardinha. Observe o teor de sódio no rótulo.', ingredients: [{food:'arroz',grams:90},{food:'feijao',grams:120},{food:'sardinha',grams:85},{food:'couve',grams:70},{food:'tomate',grams:60},{food:'oleo',grams:3}] },
    { id: 'batata-frango', title: 'Batata-doce, feijão e frango', ingredients: [{food:'batatadoce',grams:150},{food:'feijao',grams:100},{food:'frango',grams:100},{food:'couve',grams:60},{food:'cenoura',grams:60},{food:'oleo',grams:4}] },
    { id: 'ovos-abobrinha', title: 'Arroz, feijão e ovos com abobrinha', ingredients: [{food:'arroz',grams:100},{food:'feijao',grams:100},{food:'ovo',grams:100},{food:'abobrinha',grams:100},{food:'alface',grams:50},{food:'oleo',grams:3}] },
    { id: 'carne-abobora', title: 'Carne moída com abóbora', ingredients: [{food:'arroz',grams:80},{food:'feijao',grams:100},{food:'carne',grams:90},{food:'abobora',grams:120},{food:'repolho',grams:60},{food:'oleo',grams:4}] },
  ],
  afternoonSnack: [
    { id: 'ovo-fruta', title: 'Ovo e fruta', ingredients: [{food:'ovo',grams:50},{food:'maca',grams:130}] },
    { id: 'pao-sardinha', title: 'Pão com sardinha e tomate', ingredients: [{food:'pao',grams:25},{food:'sardinha',grams:40},{food:'tomate',grams:50}] },
    { id: 'iogurte-aveia', title: 'Iogurte com aveia', ingredients: [{food:'iogurte',grams:170},{food:'aveia',grams:15}] },
    { id: 'vitamina-lanche', title: 'Vitamina de mamão', ingredients: [{food:'leite',grams:150},{food:'mamao',grams:120},{food:'aveia',grams:15}] },
    { id: 'goiaba-ovo', title: 'Goiaba e ovo cozido', ingredients: [{food:'goiaba',grams:100},{food:'ovo',grams:50}] },
  ],
  dinner: [
    { id: 'frango-batata', title: 'Frango, batata e salada', ingredients: [{food:'frango',grams:110},{food:'batata',grams:150},{food:'repolho',grams:70},{food:'tomate',grams:60},{food:'oleo',grams:3}] },
    { id: 'omelete', title: 'Omelete de legumes com arroz', ingredients: [{food:'ovo',grams:150},{food:'tomate',grams:60},{food:'cenoura',grams:50},{food:'arroz',grams:60},{food:'alface',grams:50},{food:'oleo',grams:3}] },
    { id: 'sardinha-batata', title: 'Sardinha com batata e couve', ingredients: [{food:'sardinha',grams:85},{food:'batata',grams:150},{food:'couve',grams:70},{food:'tomate',grams:60},{food:'oleo',grams:2}] },
    { id: 'carne-couve', title: 'Carne moída com abóbora e couve', ingredients: [{food:'carne',grams:90},{food:'abobora',grams:150},{food:'couve',grams:70},{food:'feijao',grams:60},{food:'oleo',grams:3}] },
    { id: 'sopa', title: 'Sopa de legumes com frango', description: 'Prepare com bastante legumes e frango desfiado.', ingredients: [{food:'frango',grams:100},{food:'batata',grams:120},{food:'cenoura',grams:80},{food:'chuchu',grams:100},{food:'couve',grams:50},{food:'oleo',grams:3}] },
  ],
}

const labels: Record<MealType, string> = {
  breakfast: 'Café da manhã',
  morningSnack: 'Lanche da manhã',
  lunch: 'Almoço',
  afternoonSnack: 'Lanche da tarde',
  dinner: 'Jantar',
}
const schedule: Record<3 | 4 | 5, MealType[]> = {
  3: ['breakfast','lunch','dinner'],
  4: ['breakfast','lunch','afternoonSnack','dinner'],
  5: ['breakfast','morningSnack','lunch','afternoonSnack','dinner'],
}

export function calculateRecipe(recipe: Recipe): Nutrition {
  return recipe.ingredients.reduce<Nutrition>((total, item) => {
    const food = foods[item.food]
    const factor = item.grams / 100
    return {
      kcal: total.kcal + food.kcal * factor,
      protein: total.protein + food.protein * factor,
      fiber: total.fiber + food.fiber * factor,
      cost: total.cost + (food.pricePerKg * item.grams / 1000 / food.yield),
    }
  }, { kcal: 0, protein: 0, fiber: 0, cost: 0 })
}

function choose<T>(items: T[], seed: number): T {
  return items[((seed % items.length) + items.length) % items.length]
}

export function generateWeek(mealsPerDay: 3 | 4 | 5, seed = 0): PlannedDay[] {
  return Array.from({ length: 7 }, (_, dayIndex) => {
    const meals = schedule[mealsPerDay].map((type, slot) => {
      const options = recipes[type]
      const recipe = choose(options, seed + dayIndex * (slot + 3) + slot * 2)
      return { type, label: labels[type], recipe, nutrition: calculateRecipe(recipe) }
    })
    const total = meals.reduce<Nutrition>((sum, meal) => ({
      kcal: sum.kcal + meal.nutrition.kcal,
      protein: sum.protein + meal.nutrition.protein,
      fiber: sum.fiber + meal.nutrition.fiber,
      cost: sum.cost + meal.nutrition.cost,
    }), { kcal: 0, protein: 0, fiber: 0, cost: 0 })
    return { day: dayIndex + 1, meals, total }
  })
}

export function buildShoppingList(days: PlannedDay[]): ShoppingItem[] {
  const totals = new Map<FoodId, number>()
  for (const day of days) for (const meal of day.meals) for (const item of meal.recipe.ingredients) {
    totals.set(item.food, (totals.get(item.food) ?? 0) + item.grams)
  }
  return [...totals.entries()].map(([foodId, cookedGrams]) => {
    const food = foods[foodId]
    const purchaseGrams = cookedGrams / food.yield
    return {
      food: foodId,
      name: food.name,
      purchaseGrams,
      estimatedCost: purchaseGrams / 1000 * food.pricePerKg,
    }
  }).sort((a, b) => b.estimatedCost - a.estimatedCost)
}

export function formatQuantity(foodId: FoodId, grams: number): string {
  const unit = foods[foodId].unit
  if (!unit) return `${Math.round(grams)} g`
  const count = grams / unit.grams
  const rounded = Math.round(count * 10) / 10
  return `${rounded.toLocaleString('pt-BR')} ${rounded === 1 ? unit.singular : unit.plural} (${Math.round(grams)} g)`
}
