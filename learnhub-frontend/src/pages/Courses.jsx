import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { Badge, Button, ProgressBar, Spinner, Toast, EmptyState } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import styles from './Courses.module.css'

const ICONS = { 'Data Science':'📊','Machine Learning':'🤖','Web Development':'🌐','Backend Development':'⚙️','AI Engineering':'🧠','DevOps':'🐳' }
const getIcon = c => ICONS[c] || '📚'
const fmtTime = m => { if (!m) return '0m'; const h = Math.floor(m/60); return h>0 ? `${h}h ${m%60}m` : `${m}m` }

export default function Courses() {
  const [courses, setCourses] = useState(null)
  const [enrolled, setEnrolled] = useState({})
  const [toast, setToast] = useState('')
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    const [cRes, dRes] = await Promise.all([
      api.get('/courses'),
      user.role === 'student' ? api.get('/dashboard/student') : Promise.resolve({ data: { courseDistribution: [] } })
    ])
    setCourses(cRes.data)
    const map = {}
    dRes.data.courseDistribution?.forEach(p => { map[p.courseId] = p })
    setEnrolled(map)
  }

  const handleEnroll = async (e, courseId) => {
    e.stopPropagation()
    try {
      await api.post(`/courses/${courseId}/enroll`)
      showToast('✅ Enrolled successfully!')
      fetchAll()
    } catch(err) {
      showToast('⚠️ ' + (err.response?.data?.message || 'Error'))
    }
  }

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000) }

  if (!courses) return <Spinner />

  return (
    <div className={styles.page}>
      <div className={styles.topbar}>
        <div className={styles.title}>📚 {user.role === 'mentor' ? 'Course Catalog' : 'All Courses'}</div>
        <div style={{fontSize:13,color:'var(--muted)'}}>{courses.length} courses available</div>
      </div>

      <div className={styles.content}>
        <div className={styles.grid}>
          {courses.map(c => {
            const prog = enrolled[c._id]
            const isEnrolled = !!prog
            return (
              <div key={c._id} className={styles.card} onClick={() => navigate(`/courses/${c._id}`)}>
                <div className={styles.thumb}>{getIcon(c.category)}</div>
                <div className={styles.body}>
                  <div className={styles.meta}>
                    <Badge variant="default">{c.category}</Badge>
                    <Badge variant={c.difficulty}>{c.difficulty}</Badge>
                    {isEnrolled && <Badge variant="enrolled">Enrolled</Badge>}
                  </div>
                  <h3 className={styles.courseTitle}>{c.title}</h3>
                  <p className={styles.desc}>{c.description}</p>
                  <div className={styles.info}>
                    <span>📖 {c.lessons?.length} lessons</span>
                    <span>⏱️ {fmtTime(c.totalDuration)}</span>
                    {c.mentor && <span>👤 {c.mentor.name}</span>}
                  </div>
                  {isEnrolled && prog && (
                    <div style={{marginTop:10}}>
                      <ProgressBar value={prog.percentComplete} complete={prog.percentComplete===100} />
                      <div style={{fontSize:11,color:'var(--muted)',marginTop:4}}>{prog.percentComplete}% complete</div>
                    </div>
                  )}
                  <div className={styles.footer}>
                    {user.role === 'student'
                      ? isEnrolled
                        ? <Button variant="outline" size="sm" onClick={e => { e.stopPropagation(); navigate(`/courses/${c._id}`) }}>Continue →</Button>
                        : <Button variant="success" size="sm" onClick={e => handleEnroll(e, c._id)}>+ Enroll</Button>
                      : <span style={{fontSize:12,color:'var(--muted)'}}>{c.mentor?.name}</span>
                    }
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        {courses.length === 0 && <EmptyState icon="📚" title="No courses" description="No courses available yet" />}
      </div>
      <Toast message={toast} />
    </div>
  )
}
