import { useState, useEffect } from 'react'
import api from '../utils/api'
import { Card, Button, Badge, Spinner, Toast } from '../components/UI'
import styles from './AICoach.module.css'

const ICONS = { 'Data Science':'📊','Machine Learning':'🤖','Web Development':'🌐','Backend Development':'⚙️','AI Engineering':'🧠','DevOps':'🐳' }
const getIcon = c => ICONS[c] || '📚'

export default function AICoach() {
  const [recs, setRecs] = useState(null)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => { fetchRecs() }, [])

  const fetchRecs = async () => {
    setLoading(true); setRecs(null)
    try {
      const res = await api.get('/ai/recommendations')
      setRecs(res.data)
    } catch {
      setRecs({ insight: 'Could not load AI recommendations. Make sure key is set in your backend .env.', recommendations: [] })
    } finally { setLoading(false) }
  }

  const handleEnroll = async (courseId) => {
    try {
      await api.post(`/courses/${courseId}/enroll`)
      showToast('✅ Enrolled!')
      fetchRecs()
    } catch(e) { showToast('⚠️ ' + (e.response?.data?.message || 'Error')) }
  }

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000) }

  return (
    <div className={styles.page}>
      <div className={styles.topbar}>
        <div className={styles.title}>🤖 AI Coach</div>
        <Button variant="outline" size="sm" onClick={fetchRecs} disabled={loading}>🔄 Refresh</Button>
      </div>

      <div className={styles.content}>
        {/* AI Recs Card */}
        <div className={styles.aiCard}>
          <div className={styles.aiHeader}>
            <span style={{fontSize:22}}>🤖</span>
            <span className={styles.aiBadge}>CLAUDE AI POWERED</span>
          </div>

          {loading
            ? <><p style={{color:'var(--muted)',fontSize:14,marginBottom:16}}>Analyzing your learning patterns...</p><Spinner /></>
            : recs && <>
                <div className={styles.insight}>💡 {recs.insight}</div>
                {recs.recommendations.length > 0
                  ? <div className={styles.recGrid}>
                      {recs.recommendations.map((r, i) => (
                        <div key={i} className={styles.recCard}>
                          <div className={styles.recIcon}>{getIcon(r.course?.category)}</div>
                          <h4 className={styles.recTitle}>{r.title}</h4>
                          {r.course && <Badge variant={r.course.difficulty}>{r.course.difficulty}</Badge>}
                          <p className={styles.recReason}>{r.reason}</p>
                          {r.course && (
                            <Button variant="ghost" size="sm" style={{width:'100%',marginTop:12}} onClick={() => handleEnroll(r.courseId)}>
                              + Enroll Now
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  : <p style={{color:'var(--muted)',fontSize:14}}>You're enrolled in all available courses — great work! 🎉</p>
                }
              </>
          }
        </div>

        {/* How it works */}
        <Card>
          <div className={styles.cardTitle}>🧠 How AI Coach Works</div>
          <p className={styles.howText}>
            The AI Coach uses <strong style={{color:'var(--accent)'}}>Claude (Anthropic)</strong> to analyze your learning history —
            which courses you've started, how far you've progressed, and how much time you've invested.
            It recommends the most relevant next courses based on your unique pattern and skill gaps,
            with specific reasons for each suggestion.
          </p>
          <div className={styles.steps}>
            {['Your progress data is collected', 'Claude analyzes learning patterns', 'Personalized recommendations generated'].map((s,i) => (
              <div key={i} className={styles.step}>
                <div className={styles.stepNum}>{i+1}</div>
                <div className={styles.stepText}>{s}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Toast message={toast} />
    </div>
  )
}
