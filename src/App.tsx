import { useEffect, useState } from 'react'
import { getRedirectResult, onAuthStateChanged, signInWithRedirect, signOut, type User } from 'firebase/auth'
import { addDoc, collection, deleteDoc, getDoc, getDocs, orderBy, query, serverTimestamp, setDoc, doc, writeBatch } from 'firebase/firestore'
import { Activity, Apple, CalendarDays, Cloud, LogIn, LogOut, Save, ShieldCheck, ShoppingBasket, RefreshCw, Sun, Moon, TrendingUp, Scale } from 'lucide-react'
import { auth, db, firebaseConfigured, googleProvider } from './firebase'
import { calculateEnergy, validateProfile, type DietPlan, type Profile, type WeightEntry } from './diet'
import { ProgressDashboard } from './ProgressDashboard'
import { buildShoppingList, foods, formatQuantity, generateWeek, type PlannedDay } from './mealPlanner'

const blank: Profile = { displayName: '', mealsPerDay: 3, goal: 'equilibrio', sex: 'feminino', activityLevel: 'sedentario' }
const number = (value: number, digits = 0) => value.toLocaleString('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: digits })
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile>(blank)
  const [plans, setPlans] = useState<DietPlan[]>([])
  const [weights, setWeights] = useState<WeightEntry[]>([])
  const [weightInput, setWeightInput] = useState('')
  const [historyPeriod, setHistoryPeriod] = useState<'daily'|'weekly'|'monthly'|'quarterly'>('weekly')
  const [week, setWeek] = useState<PlannedDay[]>([])
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [message, setMessage] = useState('Entre com sua conta Google para sincronizar seu histórico.')
  const [busy, setBusy] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => window.localStorage.getItem('pratoleve-theme') === 'light' ? 'light' : 'dark')

  useEffect(() => {
    window.localStorage.setItem('pratoleve-theme', theme)
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    if (!auth) return
    let active = true
    const unsubscribe = onAuthStateChanged(auth, setUser)
    void getRedirectResult(auth).catch((error: unknown) => {
      if (!active) return
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
      const detail = code === 'auth/unauthorized-domain'
        ? 'Este domínio ainda não está autorizado no Firebase Authentication.'
        : code === 'auth/operation-not-allowed'
          ? 'O provedor Google não está habilitado no Firebase Authentication.'
          : code === 'auth/network-request-failed'
            ? 'Falha de rede durante o login. Confira sua conexão e tente novamente.'
            : 'O Google não concluiu o login. Tente novamente pelo navegador externo do celular.'
      setMessage(detail)
      setBusy(false)
    })
    return () => { active = false; unsubscribe() }
  }, [])

  useEffect(() => {
    let active = true
    setPlans([])
    setWeights([])
    setProfile({ ...blank, displayName: user?.displayName || user?.email?.split('@')[0] || '' })
    if (!user || !db) return () => { active = false }

    const uid = user.uid
    const displayName = user.displayName || ''
    const firestore = db
    async function load() {
      const [snap, weightSnap, profileSnap] = await Promise.all([
        getDocs(query(collection(firestore, 'users', uid, 'dietPlans'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(firestore, 'users', uid, 'weightEntries'), orderBy('measuredAt', 'desc'))),
        getDoc(doc(firestore, 'users', uid)),
      ])
      if (!active) return
      setPlans(snap.docs.map(d => ({ id: d.id, ...d.data() } as DietPlan)))
      setWeights(weightSnap.docs.map(d => ({ id: d.id, ...d.data() } as WeightEntry)))
      const saved = profileSnap.exists() ? profileSnap.data() : {}
      setProfile(p => ({
        ...p,
        displayName: saved.displayName || displayName,
        goal: saved.goal || p.goal,
        mealsPerDay: saved.mealsPerDay || p.mealsPerDay,
        age: saved.age, heightCm: saved.heightCm, weightKg: saved.weightKg, targetWeightKg: saved.targetWeightKg, sex: saved.sex || p.sex, activityLevel: saved.activityLevel || p.activityLevel,
      }))
    }
    void load().catch(() => {
      if (active) setMessage('Não foi possível carregar o histórico. Verifique a conexão e as regras do Firestore.')
    })
    return () => { active = false }
  }, [user])

  async function login() {
    if (!auth) {
      setMessage('Login indisponível: faltam configurações do Firebase nesta versão publicada.')
      return
    }
    setBusy(true)
    setMessage('Abrindo o login seguro do Google…')
    try {
      await signInWithRedirect(auth, googleProvider)
    } catch (error: unknown) {
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
      setMessage(code === 'auth/unauthorized-domain'
        ? 'Domínio não autorizado. Adicione afonsohenriqueb.github.io em Firebase > Authentication > Settings > Authorized domains.'
        : code === 'auth/operation-not-allowed'
          ? 'Ative o provedor Google em Firebase > Authentication > Sign-in method.'
          : 'Não foi possível iniciar o login. Verifique a conexão e tente abrir o site no Chrome ou Safari.')
      setBusy(false)
    }
  }

  async function saveProfile() {
    if (!user) { setMessage('Entre com sua conta Google antes de salvar o perfil.'); return }
    if (!db) { setMessage('Banco de dados indisponível: confira as variáveis do Firebase na publicação.'); return }
    const errors = validateProfile(profile)
    if (errors.length) { setMessage(errors.join(' ')); return }
    setBusy(true)
    setMessage('Salvando seu perfil…')
    try {
      await setDoc(doc(db, 'users', user.uid), { ...Object.fromEntries(Object.entries(profile).filter(([, value]) => value !== undefined)), updatedAt: serverTimestamp() }, { merge: true })
      setMessage('Perfil salvo com segurança.')
    } catch (error: unknown) {
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
      setMessage(code === 'permission-denied'
        ? 'O Firestore recusou a gravação. Confira se as regras firestore.rules foram publicadas no projeto Firebase.'
        : code === 'unavailable'
          ? 'Firebase temporariamente indisponível. Confira a conexão e tente novamente.'
          : 'Não foi possível salvar o perfil. Verifique sua conexão e as configurações do Firebase.')
    } finally {
      setBusy(false)
    }
  }

  async function saveWeight() {
    if (!user || !db) { setMessage('Entre com sua conta Google para registrar uma pesagem.'); return }
    const weightKg = Number(weightInput || profile.weightKg)
    if (!Number.isFinite(weightKg) || weightKg < 25 || weightKg > 350) { setMessage('Informe um peso válido entre 25 e 350 kg.'); return }
    const nextProfile = { ...profile, weightKg }
    const profileErrors = validateProfile(nextProfile)
    if (profileErrors.length) {
      setMessage('Antes de registrar a pesagem, complete e salve seu perfil. ' + profileErrors.join(' '))
      return
    }
    setBusy(true)
    try {
      const measuredAt = new Date().toISOString()
      const weightRef = doc(collection(db, 'users', user.uid, 'weightEntries'))
      const batch = writeBatch(db)
      batch.set(weightRef, { weightKg, measuredAt, createdAt: serverTimestamp() })
      batch.set(doc(db, 'users', user.uid), {
        ...Object.fromEntries(Object.entries(nextProfile).filter(([, value]) => value !== undefined)),
        updatedAt: serverTimestamp(),
      }, { merge: true })
      // As duas gravações são atômicas: ambas são confirmadas ou nenhuma é gravada.
      await batch.commit()
      setWeights(current => [...current, { id: weightRef.id, weightKg, measuredAt }].sort((a,b) => a.measuredAt.localeCompare(b.measuredAt)))
      setProfile(nextProfile)
      setWeightInput('')
      setMessage('Pesagem e perfil atualizados no histórico.')
    } catch (error: unknown) {
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
      setMessage(code === 'permission-denied'
        ? 'O Firestore recusou a gravação. Confira as regras publicadas no projeto Firebase.'
        : 'Não foi possível salvar a pesagem. Nenhuma das duas alterações foi confirmada; confira a conexão e tente novamente.')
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

  async function exportData() {
    if (!user || !db) {
      setMessage('Entre com sua conta Google para exportar seus dados.')
      return
    }
    setBusy(true)
    setMessage('Preparando a exportação completa dos seus dados…')
    try {
      const metricsSnap = await getDocs(query(
        collection(db, 'users', user.uid, 'bodyMetrics'),
        orderBy('recordedAt', 'desc'),
      ))
      const payload = {
        exportedAt: new Date().toISOString(),
        account: { uid: user.uid, email: user.email, displayName: user.displayName },
        profile,
        dietPlans: plans,
        weightEntries: weights,
        bodyMetrics: metricsSnap.docs.map(item => ({ id: item.id, ...item.data() })),
        notice: 'Estimativas informativas; não substituem avaliação profissional.',
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'pratoleve-dados-' + new Date().toISOString().slice(0, 10) + '.json'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMessage('Exportação concluída: perfil, cardápios, pesagens e avaliações incluídos.')
    } catch {
      setMessage('Não foi possível concluir a exportação completa. Confira sua conexão e tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  function createWeek() {
    setWeek(generateWeek(profile.mealsPerDay, Math.floor(Date.now() / 1000)))
    setMessage('Cardápio semanal criado. Quantidades e custos são estimativas, não uma prescrição individual.')
  }

  const energy = calculateEnergy(profile)
  const periodDays = { daily: 1, weekly: 7, monthly: 30, quarterly: 90 }[historyPeriod]
  const periodCutoff = Date.now() - periodDays * 24 * 60 * 60 * 1000
  const periodEntries = weights.filter(entry => new Date(entry.measuredAt).getTime() >= periodCutoff)
  const chartEntries = (periodEntries.length ? periodEntries : weights).slice(-12)
  const weightValues = chartEntries.map(entry => entry.weightKg)
  const minWeight = weightValues.length ? Math.min(...weightValues) : 0
  const maxWeight = weightValues.length ? Math.max(...weightValues) : 1
  const chartPoints = chartEntries.map((entry, index) => ({ x: 36 + (chartEntries.length <= 1 ? 0 : index * 288 / (chartEntries.length - 1)), y: 140 - ((entry.weightKg - minWeight + 0.1) / Math.max(1, maxWeight - minWeight + 0.2)) * 90 }))
  const shopping = buildShoppingList(week)
  const shoppingTotal = shopping.reduce((sum, item) => sum + item.estimatedCost, 0)

  return <main className="shell" data-theme={theme}>
    <header className="topbar">
      <a className="brand" href="#"><span className="brandIcon"><Apple size={21}/></span><span>Prato<span className="accent">Leve</span><small>PLANEJAMENTO INTELIGENTE</small></span></a>
      <div className="account">
        <button className="iconButton themeToggle" onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema noturno'} title={theme === 'dark' ? 'Tema claro' : 'Tema noturno'}>{theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}</button>
        {user ? <><span className="userLabel">{user.displayName || user.email}</span><button className="iconButton" onClick={() => auth && signOut(auth)} aria-label="Sair"><LogOut size={18}/></button></> :
          <button className="googleButton" onClick={login} disabled={!firebaseConfigured || busy} aria-label="Entrar com Google"><LogIn size={17}/> Entrar com Google</button>}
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
    <ProgressDashboard user={user} db={db} />
    <section className="dashboard" id="dashboard">
      <div className="sectionHead"><div><span className="kicker">01 / VISÃO GERAL</span><h2>Seu painel de evolução</h2></div><TrendingUp size={22}/></div>
      <div className="metricGrid">
        <article className="metricCard"><span>IMC estimado</span><strong>{energy ? number(energy.bmi,1) : '—'}</strong><small>{energy?.bmiLabel || 'Complete seu perfil'}</small></article>
        <article className="metricCard"><span>Metabolismo basal</span><strong>{energy ? number(energy.bmr) : '—'}</strong><small>kcal/dia em repouso</small></article>
        <article className="metricCard"><span>Gasto diário estimado</span><strong>{energy ? number(energy.tdee) : '—'}</strong><small>kcal/dia · GET</small></article>
        <article className="metricCard highlightMetric"><span>Meta diária estimada</span><strong>{energy ? number(energy.targetCalories) : '—'}</strong><small>{energy ? 'kcal/dia · cálculo automático' : 'Complete os dados para calcular'}</small></article>
      </div>
      {energy && <p className="muted">Estimativa baseada em Mifflin–St Jeor e nível de atividade. Não é prescrição médica ou nutricional; o resultado deve ser validado por profissional, especialmente em caso de doença, gestação, amamentação ou histórico de transtorno alimentar.</p>}
      <div className="historyChart">
        <div className="chartHeader"><div><strong>Evolução do peso</strong><small>Registros de pesagem</small></div><Scale size={20}/></div>
        {chartPoints.length < 2 ? <div className="empty"><TrendingUp size={24}/><strong>Seu gráfico está começando</strong><span>Registre pelo menos duas pesagens para visualizar a tendência.</span></div> :
          <svg viewBox="0 0 360 190" role="img" aria-label="Gráfico de linha da evolução do peso" className="weightChart">
            {[40,90,140].map(y=><line key={y} x1="30" y1={y} x2="330" y2={y} className="chartGridLine"/>)}
            <polyline points={chartPoints.map(p=>p.x+','+p.y).join(' ')} className="chartLine" fill="none"/>
            {chartPoints.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="4" className="chartDot"/>)}
          </svg>}
        <div className="chartPeriod">
          {(['daily','weekly','monthly','quarterly'] as const).map(period=><button key={period} className={historyPeriod===period?'periodActive':''} onClick={()=>setHistoryPeriod(period)}>{({daily:'Diário',weekly:'Semanal',monthly:'Mensal',quarterly:'Trimestral'})[period]}</button>)}
        </div>
        <div className="historySummary"><span>{weights.length} pesagens registradas</span><span>{weights.length ? 'Mais recente: '+new Date(weights[weights.length-1].measuredAt).toLocaleDateString('pt-BR') : 'Sem registros'}</span></div>
      </div>
    </section>
    <section className="grid">
      <article className="panel" id="perfil">
        <div className="sectionHead"><div><span className="kicker">01 / PERSONALIZAÇÃO</span><h2>Seu perfil</h2></div><Activity size={22}/></div>
        <p className="muted">Defina suas preferências para montar a distribuição das refeições.</p>
        <label>Como podemos chamar você?<input value={profile.displayName} onChange={e=>setProfile({...profile,displayName:e.target.value})} placeholder="Seu nome"/></label>
        <label>Objetivo<select value={profile.goal} onChange={e=>setProfile({...profile,goal:e.target.value as Profile['goal']})}><option value="equilibrio">Equilíbrio alimentar</option><option value="emagrecimento">Organização para emagrecimento</option><option value="ganho-massa">Organização para ganho de massa</option></select></label>
        <label>Refeições por dia<select value={profile.mealsPerDay} onChange={e=>setProfile({...profile,mealsPerDay:Number(e.target.value) as Profile['mealsPerDay']})}><option value={3}>3 refeições</option><option value={4}>4 refeições</option><option value={5}>5 refeições</option></select></label>
        <label>Idade<input type="number" min="18" max="100" value={profile.age ?? ''} onChange={e=>setProfile({...profile,age:Number(e.target.value)||undefined})} placeholder="Ex.: 30"/></label>
        <label>Altura (cm)<input type="number" min="100" max="250" value={profile.heightCm ?? ''} onChange={e=>setProfile({...profile,heightCm:Number(e.target.value)||undefined})} placeholder="Ex.: 170"/></label>
        <label>Peso atual (kg)<input type="number" min="25" max="350" step="0.1" value={profile.weightKg ?? ''} onChange={e=>setProfile({...profile,weightKg:Number(e.target.value)||undefined})} placeholder="Ex.: 75"/></label>
        <label>Peso desejado (kg)<input type="number" min="25" max="350" step="0.1" value={profile.targetWeightKg ?? ''} onChange={e=>setProfile({...profile,targetWeightKg:Number(e.target.value)||undefined})} placeholder="Opcional"/></label>
        <label>Sexo para a equação metabólica<select value={profile.sex || 'feminino'} onChange={e=>setProfile({...profile,sex:e.target.value as Profile['sex']})}><option value="feminino">Feminino</option><option value="masculino">Masculino</option></select></label>
        <label>Nível de atividade<select value={profile.activityLevel || 'sedentario'} onChange={e=>setProfile({...profile,activityLevel:e.target.value as Profile['activityLevel']})}><option value="sedentario">Sedentário</option><option value="leve">Leve (1–3 dias/semana)</option><option value="moderado">Moderado (3–5 dias/semana)</option><option value="alto">Alto (6–7 dias/semana)</option><option value="muito-alto">Muito alto</option></select></label>
        <button className="primary full" onClick={saveProfile} disabled={!user || busy}><Save size={17}/> Salvar perfil</button>
        <div className="weightLog"><label>Registrar peso de hoje (kg)<input type="number" step="0.1" value={weightInput} onChange={e=>setWeightInput(e.target.value)} placeholder={profile.weightKg ? String(profile.weightKg) : "Ex.: 74,5"}/></label><button className="secondary" onClick={saveWeight} disabled={!user || busy}>Registrar pesagem</button></div>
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
    <section className="history">
      <div className="sectionHead"><div><span className="kicker">05 / SEU HISTÓRICO</span><h2>Registros salvos</h2></div><div className="historyTools"><span className="count">{plans.length}</span>{user && <button className="secondary" onClick={exportData}>Exportar meus dados</button>}</div></div>
      {!user ? <div className="empty"><Cloud size={26}/><strong>Seu histórico fica na sua conta</strong><span>Entre com Google para acessar seus registros em outros dispositivos.</span></div> :
        plans.length === 0 ? <div className="empty"><CalendarDays size={26}/><strong>Nenhum registro ainda</strong><span>Salve seu primeiro planejamento para começar.</span></div> :
        <div className="planList">{plans.map(p=><article className="plan" key={p.id}><div><strong>{p.title}</strong><p>{p.notes || 'Sem observações'}</p></div><div className="planActions"><time>{new Date(p.createdAt).toLocaleDateString('pt-BR')}</time>{p.menu?.length ? <button className="secondary" onClick={() => { setWeek(p.menu || []); document.getElementById('planner')?.scrollIntoView({behavior:'smooth'}) }}>Abrir cardápio</button> : null}<button className="dangerButton" onClick={() => void deletePlan(p)} disabled={busy}>Excluir</button></div></article>)}</div>}
    </section>
    <footer><span>PratoLeve · versão inicial em desenvolvimento</span><span>Estimativas informativas; não substituem acompanhamento nutricional.</span></footer>
  </main>
}
