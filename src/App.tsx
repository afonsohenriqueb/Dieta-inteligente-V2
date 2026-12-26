import { useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { addDoc, collection, getDocs, orderBy, query, serverTimestamp, setDoc, doc } from 'firebase/firestore'
import { Activity, Apple, CalendarDays, Cloud, LogIn, LogOut, Save, ShieldCheck } from 'lucide-react'
import { auth, db, firebaseConfigured, googleProvider } from './firebase'
import { validateProfile, type DietPlan, type Profile } from './diet'

const blank: Profile = { displayName: '', mealsPerDay: 3, goal: 'equilibrio' }

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile>(blank)
  const [plans, setPlans] = useState<DietPlan[]>([])
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [message, setMessage] = useState('Entre com sua conta Google para sincronizar seu histórico.')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, setUser)
  }, [])

  useEffect(() => {
    async function load() {
      if (!user || !db) { setPlans([]); return }
      const snap = await getDocs(query(collection(db, 'users', user.uid, 'dietPlans'), orderBy('createdAt', 'desc')))
      setPlans(snap.docs.map(d => ({ id: d.id, ...d.data() } as DietPlan)))
      setProfile(p => ({ ...p, displayName: user.displayName || p.displayName }))
    }
    void load().catch(() => setMessage('Não foi possível carregar o histórico. Verifique a conexão e as regras do Firestore.'))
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
    await setDoc(doc(db, 'users', user.uid), { displayName: profile.displayName, mealsPerDay: profile.mealsPerDay, goal: profile.goal, updatedAt: serverTimestamp() }, { merge: true })
    setMessage('Perfil salvo com segurança.')
  }

  async function savePlan() {
    if (!user || !db || !title.trim()) { setMessage('Entre e informe um título para salvar.'); return }
    setBusy(true)
    try {
      const ref = await addDoc(collection(db, 'users', user.uid, 'dietPlans'), {
        title: title.trim(), notes: notes.trim(), createdAt: new Date().toISOString(), createdAtServer: serverTimestamp()
      })
      setPlans(p => [{ id: ref.id, title: title.trim(), notes: notes.trim(), createdAt: new Date().toISOString() }, ...p])
      setTitle(''); setNotes(''); setMessage('Registro salvo no seu histórico.')
    } catch { setMessage('Falha ao salvar. Verifique sua conexão e as regras de segurança.') }
    finally { setBusy(false) }
  }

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
      <p>Organize suas refeições, registre seu progresso e mantenha tudo sincronizado entre seus dispositivos.</p>
      <div className="heroActions"><a className="primary" href="#perfil">Começar meu planejamento</a><span className="privacy"><ShieldCheck size={15}/> Seus dados são privados</span></div>
    </section>
    {!firebaseConfigured && <div className="notice warning"><Cloud size={18}/> <span>Configuração pendente: copie <code>.env.example</code> para <code>.env.local</code> e informe as chaves do seu projeto Firebase.</span></div>}
    <div className="status" role="status">{message}</div>
    <section className="grid">
      <article className="panel" id="perfil">
        <div className="sectionHead"><div><span className="kicker">01 / PERSONALIZAÇÃO</span><h2>Seu perfil</h2></div><Activity size={22}/></div>
        <p className="muted">Informações básicas para organizar suas preferências.</p>
        <label>Como podemos chamar você?<input value={profile.displayName} onChange={e=>setProfile({...profile,displayName:e.target.value})} placeholder="Seu nome"/></label>
        <label>Objetivo<select value={profile.goal} onChange={e=>setProfile({...profile,goal:e.target.value as Profile['goal']})}><option value="equilibrio">Equilíbrio alimentar</option><option value="emagrecimento">Organização para emagrecimento</option><option value="ganho-massa">Organização para ganho de massa</option></select></label>
        <label>Refeições por dia<select value={profile.mealsPerDay} onChange={e=>setProfile({...profile,mealsPerDay:Number(e.target.value) as Profile['mealsPerDay']})}><option value={3}>3 refeições</option><option value={4}>4 refeições</option><option value={5}>5 refeições</option></select></label>
        <button className="primary full" onClick={saveProfile} disabled={!user}><Save size={17}/> Salvar perfil</button>
        {!user && <small className="hint">Faça login para salvar suas preferências.</small>}
      </article>
      <article className="panel">
        <div className="sectionHead"><div><span className="kicker">02 / ORGANIZAÇÃO</span><h2>Novo registro</h2></div><CalendarDays size={22}/></div>
        <p className="muted">Guarde um plano, uma semana ou observações para consultar depois.</p>
        <label>Nome do registro<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex.: Planejamento da semana"/></label>
        <label>Observações<textarea rows={4} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Refeições, lista de compras, ajustes..."/></label>
        <button className="primary full" onClick={savePlan} disabled={!user || busy}><Save size={17}/> Salvar no histórico</button>
      </article>
    </section>
    <section className="history">
      <div className="sectionHead"><div><span className="kicker">03 / SEU HISTÓRICO</span><h2>Registros salvos</h2></div><span className="count">{plans.length}</span></div>
      {!user ? <div className="empty"><Cloud size={26}/><strong>Seu histórico fica na sua conta</strong><span>Entre com Google para acessar seus registros em outros dispositivos.</span></div> :
        plans.length === 0 ? <div className="empty"><CalendarDays size={26}/><strong>Nenhum registro ainda</strong><span>Salve seu primeiro planejamento para começar.</span></div> :
        <div className="planList">{plans.map(p=><article className="plan" key={p.id}><div><strong>{p.title}</strong><p>{p.notes || 'Sem observações'}</p></div><time>{new Date(p.createdAt).toLocaleDateString('pt-BR')}</time></article>)}</div>}
    </section>
    <footer><span>PratoLeve · versão inicial</span><span>Informativo; não substitui acompanhamento nutricional.</span></footer>
  </main>
}