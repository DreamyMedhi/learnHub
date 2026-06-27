import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import api from '../utils/api'
import { Card, ProgressBar, Spinner, Button, EmptyState } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import styles from './StudentDashboard.module.css'

const PIE_COLORS = ['#1a1a18','#9a9891','#4a9e6b','#c8a96e','#b5b3ab','#5c5b57']
const fmtTime = m => { if(!m) return '0m'; const h=Math.floor(m/60); return h>0?`${h}h ${m%60}m`:`${m}m` }
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN',{month:'short',day:'numeric'}) : ''

const CustomTooltip = ({active,payload,label}) => {
  if(!active||!payload?.length) return null
  return (
    <div style={{background:'#fff',border:'1px solid #e8e6e0',borderRadius:8,padding:'8px 12px',fontSize:12,boxShadow:'0 2px 12px rgba(0,0,0,0.08)'}}>
      <div style={{color:'#9a9891',marginBottom:3}}>{label}</div>
      <div style={{color:'#1a1a18',fontWeight:500}}>{payload[0].value}m studied</div>
    </div>
  )
}

export default function StudentDashboard() {
  const [dash, setDash] = useState(null)
  const [ts, setTs] = useState(null)
  const [range, setRange] = useState(30)
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => { fetchData() }, [])
  useEffect(() => { fetchTs() }, [range])

  const fetchData = async () => {
    try {
      const res = await api.get('/dashboard/student')
      setDash(res.data)
    } finally { setLoading(false) }
  }
  const fetchTs = async () => {
    const res = await api.get(`/dashboard/timeseries?days=${range}`)
    setTs(res.data)
  }
  const exportCSV = async () => {
    const token = localStorage.getItem('token')
    const res = await fetch('/api/dashboard/export',{headers:{Authorization:`Bearer ${token}`}})
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href=url; a.download='progress.csv'; a.click()
  }

  if (loading) return <Spinner />
  if (!dash) return null
  const { summary: s, courseDistribution, recentLessons } = dash
  const pieData = courseDistribution.filter(c => c.totalTimeSpent > 0)

  return (
    <div className={styles.page}>
      <div className={styles.topbar}>
        <div className={styles.title}>Dashboard</div>
        <div className={styles.topRight}>
          <span className={styles.greeting}>Good morning, {user?.name?.split(' ')[0]}</span>
          <Button variant="outline" size="sm" onClick={exportCSV}>Export CSV</Button>
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.statsGrid}>
          {[
            {label:'Courses enrolled', value:s.totalCourses, sub:`${s.completedCourses} completed`, pct: s.totalCourses>0?Math.round(s.completedCourses/s.totalCourses*100):0},
            {label:'Lessons done', value:s.totalLessonsCompleted, sub:'total completed', pct:53},
            {label:'Time spent', value:fmtTime(s.totalTimeSpent), sub:'total learning time', pct:68},
            {label:'In progress', value:s.inProgressCourses, sub:'active courses', pct: s.totalCourses>0?Math.round(s.inProgressCourses/s.totalCourses*100):0},
          ].map(stat => (
            <div key={stat.label} className={styles.statCard}>
              <div className={styles.statLabel}>{stat.label}</div>
              <div className={styles.statValue}>{stat.value}</div>
              <div className={styles.statSub}>{stat.sub}</div>
              <div className={styles.statBar}><div className={styles.statBarFill} style={{width:`${stat.pct}%`}} /></div>
            </div>
          ))}
        </div>

        <div className={styles.chartsGrid}>
          <Card>
            <div className={styles.cardTitle}>
              Activity
              <div className={styles.tabs}>
                {[7,14,30].map(d => (
                  <button key={d} className={`${styles.tab} ${range===d?styles.tabActive:''}`} onClick={()=>setRange(d)}>{d}d</button>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={ts} margin={{top:4,right:0,left:-28,bottom:0}} barCategoryGap="30%">
                <XAxis dataKey="date" tick={{fontSize:10,fill:'#b5b3ab'}} tickFormatter={d=>d.slice(5)} interval={Math.ceil((ts?.length||1)/7)-1} axisLine={false} tickLine={false} />
                <YAxis tick={{fontSize:10,fill:'#b5b3ab'}} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip/>} cursor={{fill:'rgba(0,0,0,0.03)'}} />
                <Bar dataKey="duration" fill="#1a1a18" radius={[3,3,0,0]} opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card>
            <div className={styles.cardTitle}>Time distribution</div>
            {pieData.length === 0
              ? <EmptyState icon="📊" title="No data yet" description="Complete lessons to see distribution" />
              : <>
                  <ResponsiveContainer width="100%" height={130}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={38} outerRadius={58} dataKey="totalTimeSpent" paddingAngle={2}>
                        {pieData.map((_,i) => <Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={v=>[fmtTime(v),'Time']} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{marginTop:10}}>
                    {pieData.map((c,i) => (
                      <div key={c.courseId} style={{display:'flex',alignItems:'center',gap:8,marginBottom:5,fontSize:12}}>
                        <div style={{width:8,height:8,borderRadius:2,background:PIE_COLORS[i%PIE_COLORS.length],flexShrink:0}} />
                        <span style={{flex:1,color:'var(--text-3)',overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>{c.title.split(' ').slice(0,2).join(' ')}</span>
                        <span style={{color:'var(--text)',fontWeight:500}}>{fmtTime(c.totalTimeSpent)}</span>
                      </div>
                    ))}
                  </div>
                </>
            }
          </Card>
        </div>

        <div className={styles.twoCol}>
          <Card>
            <div className={styles.cardTitle}>Course progress</div>
            {courseDistribution.length === 0
              ? <EmptyState icon="📚" title="No courses yet" />
              : courseDistribution.map(c => (
                <div key={c.courseId} className={styles.progressItem} onClick={()=>navigate(`/courses/${c.courseId}`)}>
                  <div className={styles.progressHeader}>
                    <span className={styles.progressName}>{c.title}</span>
                    <span className={styles.progressPct}>{c.percentComplete}%</span>
                  </div>
                  <ProgressBar value={c.percentComplete} complete={c.percentComplete===100} />
                </div>
              ))
            }
          </Card>

          <Card>
            <div className={styles.cardTitle}>Recently completed</div>
            {recentLessons.length === 0
              ? <EmptyState icon="✅" title="No lessons yet" description="Start a lesson to track progress" />
              : recentLessons.map((l,i) => (
                <div key={i} className={styles.lessonItem}>
                  <div className={styles.lessonDot} />
                  <div className={styles.lessonInfo}>
                    <div className={styles.lessonTitle}>{l.lessonTitle}</div>
                    <div className={styles.lessonCourse}>{l.courseTitle}</div>
                  </div>
                  <div className={styles.lessonDate}>{fmtDate(l.completedAt)}</div>
                </div>
              ))
            }
          </Card>
        </div>
      </div>
    </div>
  )
}
