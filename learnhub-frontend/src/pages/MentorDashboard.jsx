import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { Avatar, Spinner, EmptyState } from '../components/UI'
import styles from './MentorDashboard.module.css'

const fmtTime = m => { const h = Math.floor(m / 60); return h > 0 ? `${h}h ${m % 60}m` : `${m}m` }
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Never'
const daysSince = d => d ? Math.floor((Date.now() - new Date(d)) / 86400000) : 999

export default function MentorDashboard() {
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('all')
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/dashboard/mentor').then(r => setData(r.data))
  }, [])

  if (!data) return <Spinner />

  const { students, courseStats } = data

  const enriched = students.map(s => {
    const lastSeen = s.courses.reduce((latest, c) => {
      if (!c.lastActivity) return latest
      return !latest || new Date(c.lastActivity) > new Date(latest) ? c.lastActivity : latest
    }, null)
    return { ...s, lastSeen, inactiveDays: daysSince(lastSeen) }
  })

  const activeList    = enriched.filter(s => s.inactiveDays < 7)
  const atRiskList    = enriched.filter(s => s.inactiveDays >= 7 && s.inactiveDays < 14)
  const inactiveList  = enriched.filter(s => s.inactiveDays >= 14)

  const displayed = tab === 'all' ? enriched
    : tab === 'active'   ? activeList
    : tab === 'at-risk'  ? atRiskList
    : inactiveList

  const statusOf = days =>
    days < 7   ? { label: 'Active',   bg: '#d6f0df', color: '#145c30' } :
    days < 14  ? { label: 'At risk',  bg: '#fdecc8', color: '#7c4e00' } :
                 { label: 'Inactive', bg: '#fcd9d9', color: '#7a1a1a' }

  const goToStudent = s =>
    navigate(`/mentor/student/${s.student._id}`, { state: { studentData: s } })

  return (
    <div className={styles.page}>
      <div className={styles.topbar}>
        <div className={styles.title}>Mentor dashboard</div>
      </div>

      <div className={styles.content}>

        <div className={styles.statsGrid}>
          {[
            { label: 'Total students',    value: enriched.length },
            { label: 'Active this week',  value: activeList.length,   color: '#145c30' },
            { label: 'At risk',           value: atRiskList.length,   color: '#7c4e00' },
            { label: 'Inactive 14+ days', value: inactiveList.length, color: '#7a1a1a' },
            { label: 'Courses managed',   value: courseStats.length },
            { label: 'Avg completion',    value: courseStats.length > 0
                ? Math.round(courseStats.reduce((a, c) => a + c.avgCompletion, 0) / courseStats.length) + '%'
                : '0%' },
          ].map(s => (
            <div key={s.label} className={styles.statCard}>
              <div className={styles.statLabel}>{s.label}</div>
              <div className={styles.statValue} style={s.color ? { color: s.color } : {}}>{s.value}</div>
            </div>
          ))}
        </div>

        {inactiveList.length > 0 && (
          <div className={styles.alertBanner} onClick={() => setTab('inactive')}>
            <span className={styles.alertDot} />
            <span className={styles.alertText}>
              <strong>{inactiveList.length} student{inactiveList.length > 1 ? 's' : ''}</strong> inactive for 14+ days —{' '}
              {inactiveList.slice(0, 2).map(s => s.student.name.split(' ')[0]).join(', ')}
              {inactiveList.length > 2 ? ` and ${inactiveList.length - 2} more` : ''}.
            </span>
            <span className={styles.alertLink}>View →</span>
          </div>
        )}

        <div className={styles.twoCol}>

          <div className={styles.card}>
            <div className={styles.cardTop}>
              <div className={styles.cardTitle}>Students</div>
              <div className={styles.tabs}>
                {[
                  { key: 'all',      label: `All (${enriched.length})` },
                  { key: 'active',   label: `Active (${activeList.length})` },
                  { key: 'at-risk',  label: `At risk (${atRiskList.length})` },
                  { key: 'inactive', label: `Inactive (${inactiveList.length})` },
                ].map(t => (
                  <button
                    key={t.key}
                    className={`${styles.tab} ${tab === t.key ? styles.tabOn : ''}`}
                    onClick={() => setTab(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {displayed.length === 0
              ? <EmptyState icon="👥" title="No students here" description="No students match this filter." />
              : displayed.map((s, i) => {
                  const st = statusOf(s.inactiveDays)
                  return (
                    <div key={i} className={styles.studentRow} onClick={() => goToStudent(s)}>
                      <Avatar name={s.student.name} size={36} />
                      <div className={styles.studentInfo}>
                        <div className={styles.studentName}>{s.student.name}</div>
                        <div className={styles.studentEmail}>{s.student.email}</div>
                      </div>
                      <div className={styles.studentRight}>
                        <span className={styles.pill} style={{ background: st.bg, color: st.color }}>
                          {st.label}
                        </span>
                        <div className={styles.studentMeta}>
                          {s.avgCompletion}% avg · {fmtTime(s.totalTime)}
                        </div>
                      </div>
                      <span className={styles.chevron}>›</span>
                    </div>
                  )
                })
            }
          </div>

          <div>
            <div className={styles.card} style={{ marginBottom: 14 }}>
              <div className={styles.cardTitle}>Course performance</div>
              {courseStats.map((c, i) => (
                <div key={i} className={styles.courseRow}>
                  <div className={styles.courseRowTop}>
                    <span className={styles.courseName}>{c.title}</span>
                    <span className={styles.courseMeta}>{c.enrolledCount} enrolled · {c.avgCompletion}%</span>
                  </div>
                  <div className={styles.track}>
                    <div className={styles.fill} style={{ width: `${c.avgCompletion}%` }} />
                  </div>
                  <div className={styles.courseFooter}>{c.completedCount} completed</div>
                </div>
              ))}
            </div>

            {inactiveList.length > 0 && (
              <div className={styles.nudgeCard}>
                <div className={styles.nudgeTitle}>Students needing attention</div>
                {inactiveList.map((s, i) => (
                  <div key={i} className={styles.nudgeRow} onClick={() => goToStudent(s)}>
                    <Avatar name={s.student.name} size={28} />
                    <div className={styles.nudgeInfo}>
                      <div className={styles.nudgeName}>{s.student.name}</div>
                      <div className={styles.nudgeSub}>
                        Last seen {fmtDate(s.lastSeen)} · {s.inactiveDays} days ago
                      </div>
                    </div>
                    <span className={styles.nudgeBadge}>Inactive</span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}