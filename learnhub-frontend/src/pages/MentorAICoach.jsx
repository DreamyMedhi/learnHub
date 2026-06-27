import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { Spinner, Avatar } from '../components/UI'
import styles from './MentorAICoach.module.css'

const fmtTime = m => { const h = Math.floor(m/60); return h > 0 ? `${h}h ${m%60}m` : `${m}m` }
const daysSince = d => d ? Math.floor((Date.now() - new Date(d)) / 86400000) : 999

export default function MentorAICoach() {
  const [data, setData] = useState(null)
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  useEffect(() => { fetchAndGenerate() }, [])

  const fetchAndGenerate = async () => {
    setGenerating(true)
    setError(null)
    try {
      const res = await api.get('/ai/mentor-insights')
      setData(res.data.rawData)
      setReport(res.data.report)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate insights')
    } finally {
      setLoading(false)
      setGenerating(false)
    }
  }

  if (loading) return (
    <div className={styles.page}>
      <div className={styles.topbar}><div className={styles.title}>AI Coach</div></div>
      <div className={styles.loadingWrap}>
        <Spinner />
        <p className={styles.loadingText}>Analysing your cohort data...</p>
      </div>
    </div>
  )

  return (
    <div className={styles.page}>
      <div className={styles.topbar}>
        <div className={styles.title}>AI Coach</div>
        <button className={styles.refreshBtn} onClick={fetchAndGenerate} disabled={generating}>
          {generating ? 'Generating...' : '↻ Refresh'}
        </button>
      </div>

      <div className={styles.content}>

        {error && (
          <div className={styles.errorBanner}>
            ⚠️ {error} — make sure <code>AI_API_KEY</code> is set in your .env
          </div>
        )}

        {report && (
          <>
            {/* Summary card */}
            <div className={styles.summaryCard}>
              <div className={styles.summaryHeader}>
                <div className={styles.aiLabel}>CLAUDE AI · MENTOR INSIGHTS</div>
                <div className={styles.summaryMeta}>Based on {data?.totalStudents} students across {data?.totalCourses} courses</div>
              </div>
              <p className={styles.summaryText}>{report.summary}</p>
            </div>

            {/* Stat snapshot */}
            {data && (
              <div className={styles.statsGrid}>
                {[
                  { label: 'Total students',    value: data.totalStudents },
                  { label: 'Active this week',  value: data.activeThisWeek,   color: '#145c30' },
                  { label: 'At risk',           value: data.atRisk,           color: '#7c4e00' },
                  { label: 'Inactive 14+ days', value: data.inactive,         color: '#7a1a1a' },
                  { label: 'Avg completion',    value: `${data.avgCompletion}%` },
                  { label: 'Total hours logged',value: fmtTime(data.totalTimeSpent) },
                ].map((s, i) => (
                  <div key={i} className={styles.statCard}>
                    <div className={styles.statLabel}>{s.label}</div>
                    <div className={styles.statValue} style={s.color ? { color: s.color } : {}}>{s.value}</div>
                  </div>
                ))}
              </div>
            )}

            <div className={styles.threeCol}>

              {/* At-risk alerts */}
              <div className={styles.card}>
                <div className={styles.cardTitle}>
                  <span className={styles.dot} style={{ background: '#e8a020' }} />
                  Students needing attention
                </div>
                {report.atRiskStudents?.length === 0
                  ? <div className={styles.empty}>All students are on track.</div>
                  : report.atRiskStudents?.map((s, i) => (
                    <div key={i} className={styles.alertRow}
                      onClick={() => navigate(`/mentor/student/${s.id}`, { state: { studentData: data?.rawStudents?.find(rs => rs.student._id === s.id) } })}>
                      <div className={styles.alertAvatar}>{s.name.split(' ').map(w => w[0]).join('').slice(0,2)}</div>
                      <div className={styles.alertInfo}>
                        <div className={styles.alertName}>{s.name}</div>
                        <div className={styles.alertReason}>{s.reason}</div>
                      </div>
                      <span className={styles.alertPill} style={
                        s.urgency === 'high'   ? { background: '#fcd9d9', color: '#7a1a1a' } :
                        s.urgency === 'medium' ? { background: '#fdecc8', color: '#7c4e00' } :
                                                 { background: '#e8e6de', color: '#3d3d3a' }
                      }>{s.urgency}</span>
                    </div>
                  ))
                }
              </div>

              {/* Course insights */}
              <div className={styles.card}>
                <div className={styles.cardTitle}>
                  <span className={styles.dot} style={{ background: '#1e7e44' }} />
                  Course insights
                </div>
                {report.courseInsights?.map((c, i) => (
                  <div key={i} className={styles.insightRow}>
                    <div className={styles.insightTitle}>{c.title}</div>
                    <div className={styles.insightText}>{c.insight}</div>
                    {c.action && <div className={styles.insightAction}>→ {c.action}</div>}
                  </div>
                ))}
              </div>

              {/* Recommendations */}
              <div className={styles.card}>
                <div className={styles.cardTitle}>
                  <span className={styles.dot} style={{ background: '#1e40af' }} />
                  Recommended actions
                </div>
                {report.recommendations?.map((r, i) => (
                  <div key={i} className={styles.recRow}>
                    <div className={styles.recNum}>{i + 1}</div>
                    <div>
                      <div className={styles.recTitle}>{r.action}</div>
                      <div className={styles.recDetail}>{r.detail}</div>
                    </div>
                  </div>
                ))}
              </div>

            </div>

            {/* Top performers */}
            {report.topPerformers?.length > 0 && (
              <div className={styles.card} style={{ marginTop: 14 }}>
                <div className={styles.cardTitle}>
                  <span className={styles.dot} style={{ background: '#145c30' }} />
                  Top performers this period
                </div>
                <div className={styles.performerGrid}>
                  {report.topPerformers.map((s, i) => (
                    <div key={i} className={styles.performerCard}
                      onClick={() => navigate(`/mentor/student/${s.id}`, { state: { studentData: data?.rawStudents?.find(rs => rs.student._id === s.id) } })}>
                      <Avatar name={s.name} size={36} />
                      <div className={styles.performerInfo}>
                        <div className={styles.performerName}>{s.name}</div>
                        <div className={styles.performerMeta}>{s.highlight}</div>
                      </div>
                      <span className={styles.performerBadge}>🏆</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Overall health score */}
            {report.cohortHealth && (
              <div className={styles.healthCard}>
                <div className={styles.healthLeft}>
                  <div className={styles.healthLabel}>Cohort health score</div>
                  <div className={styles.healthScore} style={{
                    color: report.cohortHealth.score >= 70 ? '#145c30' :
                           report.cohortHealth.score >= 40 ? '#7c4e00' : '#7a1a1a'
                  }}>
                    {report.cohortHealth.score}<span style={{ fontSize: 16, fontWeight: 500 }}>/100</span>
                  </div>
                  <div className={styles.healthVerdict}>{report.cohortHealth.verdict}</div>
                </div>
                <div className={styles.healthRight}>
                  <div className={styles.healthDetail}>{report.cohortHealth.detail}</div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}