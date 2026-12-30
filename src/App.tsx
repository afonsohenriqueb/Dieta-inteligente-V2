import { useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { addDoc, collection, deleteDoc, getDoc, getDocs, orderBy, query, serverTimestamp, setDoc, doc } from 'firebase/firestore'
import { Activity, Apple, CalendarDays, Cloud, LogIn, LogOut, Save, ShieldCheck, ShoppingBasket, RefreshCw } from 'lucide-react'
import { auth, db, firebaseConfigured, googleProvider } from './firebase'
import { calculateBodyMetrics, validateProfile, type DietPlan, type Profile } from './diet'
import { buildShoppingList, foods, formatQuantity, generateWeek, type PlannedDay } from './mealPlanner'

type WeightEntry = { id: string; weightKg: number; measuredAt: string }

const blank: Profile = { displayName: '', mealsPerDay: 3, goal: 'equilibrio' }
const number = (value: number, digits = 0) => value.toLocaleString('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: digits })
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile>(blank)
  const [plans, setPlans] = useState<DietPlan[]>([])
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>([])
  const [weightInput, setWeightInput] = useState('')
  const [weightDate, setWeightDate] = useState(new Date().toISOString().slice(0, 10))
  const [week, setWeek] = useState<PlannedDay[]>([])
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [message, setMessage] = useState('Entre com sua conta Google para sincronizar seu histórico.')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, setUser)
  }, [])

  useEffect(() => {
    let active = true
    setPlans([])
    setWeightEntries([])
    setProfile({ ...blank, displayName: user?.displayName || '' })
    if (!user || !db) return () => { active = false }

    // Capture authenticated values before entering the async closure so TypeScript
    // can preserve the null checks while the Firestore requests are in flight.
    const firestore = db
    const signedInUser = user

    async function load() {
      const [snap, profileSnap, weightSnap] = await Promise.all([
        getDocs(query(collection(firestore, 'users', signedInUser.uid, 'dietPlans'), orderBy('createdAt', 'desc'))),
        getDoc(doc(firestore, 'users', signedInUser.uid)),
        getDocs(query(collection(firestore, 'users', signedInUser.uid, 'weightEntries'), orderBy('measuredAt', 'desc'))),
      ])
      if (!active) return
      setPlans(snap.docs.map(d => ({ id: d.id, ...d.data() } as DietPlan)))
      setWeightEntries(weightSnap.docs.map(d => ({ id: d.id, ...d.data() } as WeightEntry)))
      const saved = profileSnap.exists() ? profileSnap.data() : {}
      setProfile(p => ({
        ...p,
        displayName: saved.displayName || signedInUser.displayName || '',
        goal: saved.goal || p.goal,
        mealsPerDay: saved.mealsPerDay || p.mealsPerDay,
        age: saved.age,
        heightCm: saved.heightCm,
        weightKg: saved.weightKg,
        sex: saved.sex,
        activityLevel: saved.activityLevel,
      }))
    }
    void load().catch(() => {
      if (active) setMessage('Não foi possível carregar o histórico. Verifique a conexão e as regras do Firestore.')
    })
    return () => { active = false }
  }, [user])

  async function login() {
    if (!auth) return
    setBusy(true)
    try { await signInWithPopup(auth, googleProvider); setMessage('Login realizado.') }
    catch { setMessage('Não foi possível entrar. Confira os domínios autorizados no Firebase.') }
    finally { setBusy(false) }
  }

  async function saveProfile() {
    if (!user || !db) return
    const errors = validateProfile(profile)
    if (errors.length) { setMessage(errors.join(' ')); return }
    try {
      await setDoc(doc(db, 'users', user.uid), {
        displayName: profile.displayName, mealsPerDay: profile.mealsPerDay, goal: profile.goal,
        ...(profile.age !== undefined ? { age: profile.age } : {}),
        ...(profile.heightCm !== undefined ? { heightCm: profile.heightCm } : {}),
        ...(profile.weightKg !== undefined ? { weightKg: profile.weightKg } : {}),
        ...(profile.sex !== undefined ? { sex: profile.sex } : {}),
        ...(profile.activityLevel !== undefined ? { activityLevel: profile.activityLevel } : {}),
        updatedAt: serverTimestamp(),
      }, { merge: true })
      setMessage('Perfil salvo com segurança.')
    } catch {
      setMessage('Não foi possível salvar o perfil. Verifique sua conexão e as regras do Firestore.')
    }
  }

  async function saveWeight() {
    if (!user || !db) return
    const weightKg = Number(weightInput)
    if (!Number.isFinite(weightKg) || weightKg < 25 || weightKg > 350) {
      setMessage('Informe um peso entre 25 e 350 kg.')
      return
    }
    if (!weightDate || Number.isNaN(new Date(weightDate).getTime())) {
      setMessage('Informe uma data válida para a pesagem.')
      return
    }
    setBusy(true)
    try {
      const measuredAt = new Date(weightDate + 'T12:00:00').toISOString()
      const ref = await addDoc(collection(db, 'users', user.uid, 'weightEntries'), {
        weightKg, measuredAt, createdAt: serverTimestamp(),
      })
      setWeightEntries(current => [{ id: ref.id, weightKg, measuredAt }, ...current].sort((a,b) => b.measuredAt.localeCompare(a.measuredAt)))
      setWeightInput('')
      setMessage('Pesagem salva no seu histórico.')
    } catch {
      setMessage('Não foi possível salvar a pesagem. Verifique sua conexão e as regras do Firestore.')
    } finally { setBusy(false) }
  }

  async function savePlan() {
    if (!user || !db || !title.trim()) { setMessage('Entre e informe um título para salvar.'); return }
    setBusy(true)
    try {
      const createdAt = new Date().toISOString()
      const ref = await addDoc(collection(db, 'users', user.uid, 'dietPlans'), {
        title: title.trim(), notes: notes.trim(), createdAt, createdAtServer: serverTimestamp(),
        mealsPerDay: profile.mealsPerDay, menu: week.length ? week : null,
      })
      setPlans(p => [{ id: ref.id, title: title.trim(), notes: notes.trim(), createdAt, mealsPerDay: profile.mealsPerDay, menu: week.length ? week : null }, ...p])
      setTitle(''); setNotes(''); setMessage('Registro salvo no seu histórico.')
    } catch { setMessage('Falha ao salvar. Verifique sua conexão e as regras de segurança.') }
    finally { setBusy(false) }
  }

  async function deletePlan(plan: DietPlan) {
    if (!user || !db) return
    if (!window.confirm('Excluir o registro "' + plan.title + '"? Esta ação não pode ser desfeita.')) return
    setBusy(true)
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'dietPlans', plan.id))
      setPlans(current => current.filter(item => item.id !== plan.id))
      setMessage('Registro excluído do seu histórico.')
    } catch {
      setMessage('Não foi possível excluir o registro. Confira sua conexão e as regras do Firestore.')
    } finally { setBusy(false) }
  }

  function exportData() {
    const payload = { exportedAt: new Date().toISOString(), account: { uid: user?.uid, email: user?.email, displayName: user?.displayName }, profile, dietPlans: plans, weightEntries, notice: 'Estimativas informativas; não substituem avaliação profissional.' }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'pratoleve-dados-' + new Date().toISOString().slice(0, 10) + '.json'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    setMessage('Exportação preparada com os dados carregados nesta sessão.')
  }

  function createWeek() {
    setWeek(generateWeek(profile.mealsPerDay, Math.floor(Date.now() / 1000)))
    setMessage('Cardápio semanal criado. Quantidades e custos são estimativas, não uma prescrição individual.')
  }

  const shopping = buildShoppingList(week)
  const shoppingTotal = shopping.reduce((sum, item) => sum + item.estimatedCost, 0)
  const bodyMetrics = calculateBodyMetrics(profile)
  const chronologicalWeights = [...weightEntries].sort((a, b) => a.measuredAt.localeCompare(b.measuredAt))
  const chartWeights = chronologicalWeights.slice(-12)
  const chartMin = chartWeights.length ? Math.min(...chartWeights.map(item => item.weightKg)) - 1 : 0
  const chartMax = chartWeights.length ? Math.max(...chartWeights.map(item => item.weightKg)) + 1 : 1
  const chartRange = Math.max(chartMax - chartMin, 1)
  const chartPoints = chartWeights.map((item, index) => ({
    x: chartWeights.length === 1 ? 300 : 24 + index * (552 / (chartWeights.length - 1)),
    y: 166 - ((item.weightKg - chartMin) / chartRange) * 132,
    ...item,
  }))
  const chartLine = chartPoints.map(point => `${point.x},${point.y}`).join(' ')

  return <main className="shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brandIcon"><Apple size={21}/></span><span>Prato<span className="accent">Leve</span><small>PLANEJAMENTO INTELIGENTE</small></span></a>
      <div className="account">
        {user ? <><span className="userLabel">{user.displayName || user.email}</span><button className="iconButton" onClick={() => auth && signOut(auth)} aria-label="Sair"><LogOut size={18}/></button></> :
          <button className="googleButton" onClick={login} disabled={!firebaseConfigured || busy}><LogIn size={17}/> Entrar com Google</button>}
      </div>
    </header>
    <section className="hero">
      <div className="eyebrow"><span className="dot"/> SEU PLANEJAMENTO, NO SEU RITMO</div>
      <h1>Comer bem pode ser <em>mais simples.</em></h1>
      <p>Organize refeições econômicas, consulte estimativas nutricionais e mantenha seus planejamentos sincronizados entre dispositivos.</p>
      <div className="heroActions"><a className="primary" href="#perfil">Começar meu planejamento</a><span className="privacy"><ShieldCheck size={15}/> Seus dados são privados</span></div>
    </section>
    {!firebaseConfigured && <div className="notice warning"><Cloud size={18}/> <span>Configuração pendente: copie <code>.env.example</code> para <code>.env.local</code> e informe as chaves do seu projeto Firebase.</span></div>}
    <div className="status" role="status">{message}</div>
    <section className="grid">
      <article className="panel" id="perfil">
        <div className="sectionHead"><div><span className="kicker">01 / PERSONALIZAÇÃO</span><h2>Seu perfil</h2></div><Activity size={22}/></div>
        <p className="muted">Defina suas preferências para montar a distribuição das refeições.</p>
        <label>Como podemos chamar você?<input value={profile.displayName} onChange={e=>setProfile({...profile,displayName:e.target.value})} placeholder="Seu nome"/></label>
        <label>Idade (anos)<input type="number" min="18" max="100" value={profile.age ?? ''} onChange={e=>setProfile({...profile,age:e.target.value ? Number(e.target.value) : undefined})} placeholder="Ex.: 30"/></label>
        <label>Altura (cm)<input type="number" min="100" max="250" value={profile.heightCm ?? ''} onChange={e=>setProfile({...profile,heightCm:e.target.value ? Number(e.target.value) : undefined})} placeholder="Ex.: 170"/></label>
        <label>Peso atual (kg)<input type="number" min="25" max="350" step="0.1" value={profile.weightKg ?? ''} onChange={e=>setProfile({...profile,weightKg:e.target.value ? Number(e.target.value) : undefined})} placeholder="Ex.: 70"/></label>
        <label>Sexo para a estimativa de TMB<select value={profile.sex ?? ''} onChange={e=>setProfile({...profile,sex:e.target.value ? e.target.value as NonNullable<Profile['sex']> : undefined})}><option value="">Selecione</option><option value="feminino">Feminino</option><option value="masculino">Masculino</option></select></label>
        <label>Nível de atividade<select value={profile.activityLevel ?? 'sedentario'} onChange={e=>setProfile({...profile,activityLevel:e.target.value as NonNullable<Profile['activityLevel']>})}><option value="sedentario">Sedentário</option><option value="leve">Leve</option><option value="moderado">Moderado</option><option value="alto">Alto</option><option value="muito-alto">Muito alto</option></select></label>
        {bodyMetrics && <div className="status" aria-live="polite"><strong>Estimativas informativas</strong><br/>IMC: {number(bodyMetrics.bmi,1)} ({bodyMetrics.bmiCategory.replace('-', ' ')}) · TMB: {number(bodyMetrics.bmrKcal)} kcal/dia · Gasto diário estimado: {number(bodyMetrics.estimatedDailyEnergyKcal)} kcal/dia.<br/><small>Não são diagnóstico nem prescrição alimentar. A estimativa de gasto usa fator de atividade e pode variar individualmente.</small></div>}
        <label>Objetivo<select value={profile.goal} onChange={e=>setProfile({...profile,goal:e.target.value as Profile['goal']})}><option value="equilibrio">Equilíbrio alimentar</option><option value="emagrecimento">Organização para emagrecimento</option><option value="ganho-massa">Organização para ganho de massa</option></select></label>
        <label>Refeições por dia<select value={profile.mealsPerDay} onChange={e=>setProfile({...profile,mealsPerDay:Number(e.target.value) as Profile['mealsPerDay']})}><option value={3}>3 refeições</option><option value={4}>4 refeições</option><option value={5}>5 refeições</option></select></label>
        <button className="primary full" onClick={saveProfile} disabled={!user}><Save size={17}/> Salvar perfil</button>
        {!user && <small className="hint">Faça login para salvar suas preferências.</small>}
      </article>
      <article className="panel">
        <div className="sectionHead"><div><span className="kicker">02 / ORGANIZAÇÃO</span><h2>Novo registro</h2></div><CalendarDays size={22}/></div>
        <p className="muted">Guarde seu cardápio semanal, anotações e planejamento para consultar depois.</p>
        <label>Nome do registro<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex.: Planejamento da semana"/></label>
        <label>Observações<textarea rows={4} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Preferências, substituições, lista de compras..."/></label>
        <button className="primary full" onClick={savePlan} disabled={!user || busy}><Save size={17}/> Salvar no histórico</button>
        {!user && <small className="hint">Entre com Google para sincronizar seus registros.</small>}
      </article>
    </section>
    <section className="planner" id="planner">
      <div className="sectionHead"><div><span className="kicker">03 / CARDÁPIO AUTOMÁTICO</span><h2>Sua semana de refeições</h2></div><button className="secondary" onClick={createWeek}><RefreshCw size={16}/> Gerar semana</button></div>
      <p className="muted">Sugestões econômicas com porções-base. O sistema não define meta de calorias nem substitui avaliação de nutricionista.</p>
      {week.length === 0 ? <div className="empty"><CalendarDays size={27}/><strong>Seu cardápio ainda não foi gerado</strong><span>Escolha 3, 4 ou 5 refeições no perfil e gere uma semana.</span><button className="primary" onClick={createWeek}>Gerar cardápio semanal</button></div> :
        <div className="weekGrid">{week.map(day=><article className="dayCard" key={day.day}>
          <div className="dayTitle"><strong>Dia {day.day}</strong><span>{number(day.total.kcal)} kcal estimadas</span></div>
          {day.meals.map((meal,index)=><div className="meal" key={meal.recipe.id + index}>
            <span className="mealLabel">{meal.label}</span><strong>{meal.recipe.title}</strong>
            {meal.recipe.description && <p>{meal.recipe.description}</p>}
            <ul>{meal.recipe.ingredients.map((item,i)=><li key={item.food+i}>{foods[item.food].name} — {formatQuantity(item.food,item.grams)}</li>)}</ul>
            <div className="mealStats"><span>{number(meal.nutrition.kcal)} kcal</span><span>{number(meal.nutrition.protein,1)} g proteína</span><span>{money(meal.nutrition.cost)}</span></div>
          </div>)}
          <div className="dayTotal"><span>Proteína {number(day.total.protein,1)} g · Fibra {number(day.total.fiber,1)} g</span><strong>{money(day.total.cost)} / dia</strong></div>
        </article>)}</div>}
      {week.length > 0 && <div className="shoppingPanel">
        <div className="sectionHead"><div><span className="kicker">04 / LISTA DE COMPRAS</span><h2>Estimativa para 7 dias</h2></div><ShoppingBasket size={22}/></div>
        <div className="shoppingRows">{shopping.map(item=><div className="shoppingRow" key={item.food}><span>{item.name}</span><span>{item.purchaseGrams < 1000 ? number(item.purchaseGrams) + ' g' : number(item.purchaseGrams/1000,2) + ' kg'}</span><strong>{money(item.estimatedCost)}</strong></div>)}</div>
        <div className="shoppingTotal"><span>Custo estimado da compra</span><strong>{money(shoppingTotal)}</strong></div>
        <small className="hint">Preços são referências aproximadas e variam por cidade, mercado e época. A quantidade de compra considera rendimento médio de preparo e pode exigir arredondamento para embalagens reais.</small>
      </div>}
    </section>
    <section className="history weightHistory">
      <div className="sectionHead"><div><span className="kicker">05 / EVOLUÇÃO</span><h2>Histórico de peso</h2></div><Activity size={22}/></div>
      <p className="muted">Registre suas pesagens para acompanhar a evolução ao longo do tempo. Os registros são privados e vinculados à sua conta.</p>
      {user ? <>
        <div className="weightForm">
          <label>Peso (kg)<input type="number" min="25" max="350" step="0.1" inputMode="decimal" value={weightInput} onChange={e=>setWeightInput(e.target.value)} placeholder="Ex.: 72,5"/></label>
          <label>Data da pesagem<input type="date" value={weightDate} max={new Date().toISOString().slice(0,10)} onChange={e=>setWeightDate(e.target.value)}/></label>
          <button className="primary" onClick={saveWeight} disabled={busy}>Salvar pesagem</button>
        </div>
        {chartPoints.length > 0 ? <div className="weightChart">
          <div className="weightChartHead"><strong>Evolução recente</strong><span>Últimas {chartPoints.length} pesagens</span></div>
          <svg viewBox="0 0 600 190" role="img" aria-label="Gráfico de evolução do peso em quilogramas">
            {[34,100,166].map(y=><line key={y} x1="24" x2="576" y1={y} y2={y} stroke="#493b59" strokeDasharray="4 5"/> )}
            <polyline points={chartLine} fill="none" stroke="#b99be9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            {chartPoints.map(point=><circle key={point.id} cx={point.x} cy={point.y} r="5" fill="#d8c1ff" stroke="#211a2d" strokeWidth="2"><title>{number(point.weightKg,1)} kg — {new Date(point.measuredAt).toLocaleDateString('pt-BR')}</title></circle>)}
          </svg>
          <div className="weightChartLabels"><span>{new Date(chartWeights[0].measuredAt).toLocaleDateString('pt-BR')}</span><span>{new Date(chartWeights[chartWeights.length-1].measuredAt).toLocaleDateString('pt-BR')}</span></div>
          <small className="hint">O gráfico mostra até 12 registros mais recentes. Oscilações de peso são normais e devem ser interpretadas com contexto.</small>
        </div> : <div className="empty"><Activity size={25}/><strong>Sem pesagens registradas</strong><span>Salve sua primeira pesagem para iniciar o acompanhamento.</span></div>}
        {weightEntries.length > 0 && <div className="weightList">{weightEntries.slice(0,12).map(entry=><div className="weightRow" key={entry.id}><span>{new Date(entry.measuredAt).toLocaleDateString('pt-BR')}</span><strong>{number(entry.weightKg,1)} kg</strong></div>)}</div>}
      </> : <div className="empty"><Cloud size={25}/><strong>Entre para acompanhar sua evolução</strong><span>Suas pesagens serão sincronizadas na sua conta.</span></div>}
    </section>
    <section className="history">
      <div className="sectionHead"><div><span className="kicker">05 / SEU HISTÓRICO</span><h2>Registros salvos</h2></div><div className="historyTools"><span className="count">{plans.length}</span>{user && <button className="secondary" onClick={exportData}>Exportar meus dados</button>}</div></div>
      {!user ? <div className="empty"><Cloud size={26}/><strong>Seu histórico fica na sua conta</strong><span>Entre com Google para acessar seus registros em outros dispositivos.</span></div> :
        plans.length === 0 ? <div className="empty"><CalendarDays size={26}/><strong>Nenhum registro ainda</strong><span>Salve seu primeiro planejamento para começar.</span></div> :
        <div className="planList">{plans.map(p=><article className="plan" key={p.id}><div><strong>{p.title}</strong><p>{p.notes || 'Sem observações'}</p></div><div className="planActions"><time>{new Date(p.createdAt).toLocaleDateString('pt-BR')}</time>{p.menu?.length ? <button className="secondary" onClick={() => { setWeek(p.menu || []); document.getElementById('planner')?.scrollIntoView({behavior:'smooth'}) }}>Abrir cardápio</button> : null}<button className="dangerButton" onClick={() => void deletePlan(p)} disabled={busy}>Excluir</button></div></article>)}</div>}
    </section>
    <footer><span>PratoLeve · versão inicial em desenvolvimento</span><span>Estimativas informativas; não substituem acompanhamento nutricional.</span></footer>
  </main>
}
