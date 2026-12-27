import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, getDocs, orderBy, query, serverTimestamp } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { Activity, Scale, Flame, CalendarDays } from 'lucide-react'

type Props = { user: User | null; db: Firestore | null }
type RecordItem = { id: string; recordedAt: string; weightKg: number; heightCm: number; age: number; sex: 'female' | 'male'; activity: number; goal: 'lose' | 'maintain' | 'gain'; calories: number }
type Range = 'day' | 'week' | 'month' | 'quarter'

const fmt = (n: number, digits = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: digits })
const activityNames: Record<number,string> = { 1.2: 'Sedentário', 1.375: 'Levemente ativo', 1.55: 'Moderadamente ativo', 1.725: 'Muito ativo', 1.9: 'Extremamente ativo' }
function metrics(r: Pick<RecordItem,'weightKg'|'heightCm'|'age'|'sex'|'activity'>) {
  const h = r.heightCm / 100
  const bmi = r.weightKg / (h*h)
  const bmr = 10*r.weightKg + 6.25*r.heightCm - 5*r.age + (r.sex === 'male' ? 5 : -161)
  return { bmi, bmr, tdee: bmr*r.activity }
}
function rangeDays(range: Range) { return range === 'day' ? 1 : range === 'week' ? 7 : range === 'month' ? 30 : 90 }
function chartPoints(records: RecordItem[]) {
  if (!records.length) return ''
  const min = Math.min(...records.map(r=>r.weightKg))-1
  const max = Math.max(...records.map(r=>r.weightKg))+1
  return records.map((r,i) => {
    const x = records.length === 1 ? 50 : 8 + i*84/(records.length-1)
    const y = 88 - ((r.weightKg-min)/(max-min || 1))*76
    return x+','+y
  }).join(' ')
}

export function ProgressDashboard({ user, db }: Props) {
  const [records,setRecords] = useState<RecordItem[]>([])
  const [weight,setWeight] = useState(''); const [height,setHeight] = useState('')
  const [age,setAge] = useState(''); const [sex,setSex] = useState<'female'|'male'>('female')
  const [activity,setActivity] = useState('1.2')
  const [goal,setGoal] = useState<'lose'|'maintain'|'gain'>('maintain')
  const [caloriePlan,setCaloriePlan] = useState('1500')
  const [range,setRange] = useState<Range>('week')
  const [notice,setNotice] = useState('Registre suas medidas para começar a acompanhar a evolução.')
  const [saving,setSaving] = useState(false)

  useEffect(() => {
    let active = true
    if (!user || !db) { setRecords([]); return }
    getDocs(query(collection(db,'users',user.uid,'bodyMetrics'),orderBy('recordedAt','desc')))
      .then(s=>{ if(active) setRecords(s.docs.map(d=>({id:d.id,...d.data()} as RecordItem))) })
      .catch(()=>{ if(active) setNotice('Não foi possível carregar as medidas. Confira as regras do Firestore.') })
    return ()=>{ active=false }
  },[user,db])

  const latest = records[0]
  const current = latest ? metrics(latest) : null
  const visible = useMemo(()=>{
    const cutoff = Date.now() - rangeDays(range)*86400000
    return records.filter(r=>new Date(r.recordedAt).getTime() >= cutoff).slice(0,14).reverse()
  },[records,range])
  const chart = chartPoints(visible)
  const goalLabel = goal === 'lose' ? 'Perder peso' : goal === 'gain' ? 'Ganhar peso/massa' : 'Manter peso'
  async function saveMeasurement() {
    if (!user || !db) { setNotice('Entre com Google para salvar suas medidas com segurança.'); return }
    const w=Number(weight), h=Number(height), a=Number(age), act=Number(activity)
    if (!(w>=25 && w<=350 && h>=100 && h<=250 && a>=18 && a<=100)) { setNotice('Confira os dados: peso, altura e idade precisam estar em faixas válidas.'); return }
    const record: Omit<RecordItem,'id'> = { recordedAt:new Date().toISOString(), weightKg:w, heightCm:h, age:a, sex, activity:act, goal, calories:Number(caloriePlan) }
    setSaving(true)
    try {
      const ref=await addDoc(collection(db,'users',user.uid,'bodyMetrics'),{...record,createdAt:serverTimestamp()})
      setRecords(old=>[{id:ref.id,...record},...old])
      setNotice('Medida registrada no seu histórico.')
    } catch { setNotice('Falha ao salvar. Verifique sua conexão e as regras do Firestore.') }
    finally { setSaving(false) }
  }

  return <section className="progressDashboard" id="evolucao">
    <div className="sectionHead"><div><span className="kicker">PAINEL DE SAÚDE E EVOLUÇÃO</span><h2>Seu progresso, acompanhado de perto</h2></div><Activity size={23}/></div>
    <p className="muted">Registre medidas ao longo do tempo e acompanhe tendências. IMC, metabolismo e gasto energético são estimativas, não diagnósticos ou prescrição.</p>
    <div className="metricCards">
      <article className="metricCard"><span><Scale size={17}/> IMC</span><strong>{current ? fmt(current.bmi,1) : '—'}</strong><small>{current ? 'Índice de massa corporal' : 'Aguardando medidas'}</small></article>
      <article className="metricCard"><span><Flame size={17}/> Metabolismo basal</span><strong>{current ? Math.round(current.bmr).toLocaleString('pt-BR') : '—'}</strong><small>kcal por dia, estimadas</small></article>
      <article className="metricCard"><span><Activity size={17}/> Gasto diário estimado</span><strong>{current ? Math.round(current.tdee).toLocaleString('pt-BR') : '—'}</strong><small>GET considerando atividade</small></article>
    </div>
    <div className="progressColumns">
      <div className="progressForm">
        <h3><CalendarDays size={18}/> Registrar avaliação</h3>
        <div className="progressFields">
          <label>Peso atual (kg)<input type="number" min="25" max="350" step="0.1" value={weight} onChange={e=>setWeight(e.target.value)} placeholder="Ex.: 75,5"/></label>
          <label>Altura (cm)<input type="number" min="100" max="250" value={height} onChange={e=>setHeight(e.target.value)} placeholder="Ex.: 170"/></label>
          <label>Idade<input type="number" min="18" max="100" value={age} onChange={e=>setAge(e.target.value)} placeholder="Anos"/></label>
          <label>Sexo para fórmula metabólica<select value={sex} onChange={e=>setSex(e.target.value as typeof sex)}><option value="female">Feminino</option><option value="male">Masculino</option></select></label>
          <label>Atividade física<select value={activity} onChange={e=>setActivity(e.target.value)}>{Object.entries(activityNames).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
          <label>Objetivo<select value={goal} onChange={e=>setGoal(e.target.value as typeof goal)}><option value="lose">Perder peso</option><option value="maintain">Manter peso</option><option value="gain">Ganhar peso/massa</option></select></label>
          <label className="wideField">Plano de referência<select value={caloriePlan} onChange={e=>setCaloriePlan(e.target.value)}>{[1000,1200,1500,1800].map(v=><option key={v} value={v}>{v.toLocaleString('pt-BR')} kcal/dia</option>)}</select></label>
        </div>
        <button className="primary full" onClick={()=>void saveMeasurement()} disabled={saving || !user}>{saving ? 'Salvando…' : 'Salvar avaliação'}</button>
        <small className="hint">Os planos de 1.000 e 1.200 kcal aparecem como referências solicitadas, mas não serão recomendados automaticamente. Metas restritivas exigem avaliação individual de nutricionista.</small>
        {!user && <small className="hint">Entre com Google para manter seu histórico sincronizado.</small>}
      </div>
      <div className="progressChartPanel">
        <div className="chartHeader"><div><h3>Evolução do peso</h3><small>{records.length} avaliações registradas</small></div><select aria-label="Período do gráfico" value={range} onChange={e=>setRange(e.target.value as Range)}><option value="day">Diário · 24h</option><option value="week">Semanal · 7 dias</option><option value="month">Mensal · 30 dias</option><option value="quarter">Trimestral · 90 dias</option></select></div>
        {visible.length ? <><div className="weightChart"><svg viewBox="0 0 100 100" role="img" aria-label="Gráfico de linha da evolução do peso"><line x1="8" y1="12" x2="92" y2="12"/><line x1="8" y1="50" x2="92" y2="50"/><line x1="8" y1="88" x2="92" y2="88"/>{visible.length>1 && <polyline points={chart} />}{visible.map((r,i)=>{const min=Math.min(...visible.map(x=>x.weightKg))-1;const max=Math.max(...visible.map(x=>x.weightKg))+1;const x=visible.length===1?50:8+i*84/(visible.length-1);const y=88-((r.weightKg-min)/(max-min||1))*76;return <circle key={r.id} cx={x} cy={y} r="2.2"/>})}</svg></div><div className="chartLegend"><strong>{fmt(visible[visible.length-1].weightKg)} kg</strong><span>Registro mais recente no período</span></div><div className="recordList">{visible.slice(-5).reverse().map(r=><div key={r.id}><span>{new Date(r.recordedAt).toLocaleDateString('pt-BR')}</span><strong>{fmt(r.weightKg)} kg</strong></div>)}</div></> : <div className="empty chartEmpty"><Activity size={25}/><strong>Sem registros neste período</strong><span>Adicione uma avaliação para formar seu gráfico. O histórico fica disponível por dia, semana, mês e trimestre.</span></div>}
      </div>
    </div>
    <div className="historyNotice" role="status">{notice}</div>
  </section>
}
