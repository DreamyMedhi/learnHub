import { useState, useEffect } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import api from '../utils/api'
import { Avatar, Spinner, ProgressBar } from '../components/UI'
import styles from './MentorStudentDetail.module.css'

const fmtTime = m => { if (!m) return '0m'; const h = Math.floor(m / 60); return h > 0 ? `${h}h ${m % 60}m` : `${m}m` }
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'
const daysSince = d => d ? Math.floor((Date.now() - new Date(d)) / 86400000) : null
const ICONS = { 'Data Science':'📊','Machine Learning':'🤖','Web Development':'🌐','Backend Development':'⚙️','AI Engineering':'🧠','DevOps':'🐳' }
const icon = c => ICONS[c] || '📚'

const ChartTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#fff', border: '1px solid #d4d1c7', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
      <div style={{ color: '#6f6e69', marginBottom: 2 }}>{label}</div>
      <div style={{ color: '#111110', fontWeight: 600 }}>{payload[0].value}m studied</div>
    </div>
  )
}

export default function MentorStudentDetail() {
  const { studentId } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const studentData = state?.studentData || null
  const [timeSeries, setTimeSeries] = useState(null)
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    api.get('/dashboard/timeseries?days=30').then(r => setTimeSeries(r.data)).catch(() => {})
  }, [studentId])

  if (!studentData) return (
    <div className={styles.page}>
      <div className={styles.topbar}>
        <button className={styles.back} onClick={() => navigate('/dashboard')}>← Back</button>
      </div>
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)', fontSize: 14 }}>
        Student not found.{' '}
        <span style={{ color: 'var(--text)', cursor: 'pointer', textDecoration: 'underline' }} onClick={() => navigate('/dashboard')}>
          Go back
        </span>
      </div>
    </div>
  )

  const { student, courses, totalTime, avgCompletion } = studentData

  const lastSeen = courses.reduce((latest, c) => {
    if (!c.lastActivity) return latest
    return !latest || new Date(c.lastActivity) > new Date(latest) ? c.lastActivity : latest
  }, null)

  const inactiveDays = daysSince(lastSeen)

  const completedCourses   = courses.filter(c => c.percentComplete === 100)
  const inProgressCourses  = courses.filter(c => c.percentComplete > 0 && c.percentComplete < 100)
  const notStartedCourses  = courses.filter(c => c.percentComplete === 0)

  const allScores = courses.flatMap(c =>
    (c.lessons || [])
      .filter(l => l.score !== null && l.score !== undefined)
      .map(l => ({ ...l, courseTitle: c.title }))
  )
  const avgScore = allScores.length > 0
    ? Math.round(allScores.reduce((a, l) => a + l.score, 0) / allScores.length)
    : null

  const statusInfo =
    inactiveDays === null         ? { label: 'Unknown',  bg: '#e8e6de', color: '#3d3d3a' } :
    inactiveDays < 7              ? { label: 'Active',   bg: '#d6f0df', color: '#145c30' } :
    inactiveDays < 14             ? { label: 'At risk',  bg: '#fdecc8', color: '#7c4e00' } :
                                    { label: 'Inactive', bg: '#fcd9d9', color: '#7a1a1a' }

  const TABS = ['overview', 'courses', 'activity', 'assessments']

  return (
    <div className={styles.page}>
      <div className={styles.topbar}>
        <button className={styles.back} onClick={() => navigate('/dashboard')}>← Back to dashboard</button>
      </div>

      <div className={styles.content}>

        {/* ── Hero ── */}
        <div className={styles.hero}>
          <Avatar name={student.name} size={52} />
          <div className={styles.heroBody}>
            <div className={styles.heroTop}>
              <div>
                <h1 className={styles.heroName}>{student.name}</h1>
                <div className={styles.heroEmail}>{student.email}</div>
              </div>
              <span className={styles.statusPill} style={{ background: statusInfo.bg, color: statusInfo.color }}>
                {statusInfo.label}
              </span>
            </div>
            <div className={styles.heroStats}>
              {[
                { val: courses.length,         label: 'Enrolled' },
                { val: completedCourses.length, label: 'Completed' },
                { val: fmtTime(totalTime),      label: 'Total time' },
                { val: `${avgCompletion}%`,     label: 'Avg completion' },
                { val: inactiveDays !== null ? `${inactiveDays}d ago` : '—',
                  label: 'Last active',
                  color: inactiveDays > 14 ? '#7a1a1a' : inactiveDays > 7 ? '#7c4e00' : '#145c30' },
                ...(avgScore !== null ? [{ val: `${avgScore}%`, label: 'Avg score', color: avgScore >= 70 ? '#145c30' : '#7c4e00' }] : []),
              ].map((s, i, arr) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center' }}>
                  <div className={styles.heroStat}>
                    <div className={styles.heroStatVal} style={s.color ? { color: s.color } : {}}>{s.val}</div>
                    <div className={styles.heroStatLabel}>{s.label}</div>
                  </div>
                  {i < arr.length - 1 && <div className={styles.heroDivider} />}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className={styles.tabRow}>
          {TABS.map(t => (
            <button
              key={t}
              className={`${styles.tab} ${tab === t ? styles.tabOn : ''}`}
              onClick={() => setTab(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* ── Overview ── */}
        {tab === 'overview' && (
          <div>
            {inactiveDays >= 14 && (
              <div className={styles.warnBanner}>
                <span>⚠️</span>
                <div>
                  <strong>{student.name.split(' ')[0]} hasn't logged in for {inactiveDays} days.</strong>
                  {' '}Last seen {fmtDate(lastSeen)}. Consider reaching out to re-engage them.
                </div>
              </div>
            )}
            {inactiveDays >= 7 && inactiveDays < 14 && (
              <div className={styles.cautionBanner}>
                <span>⚡</span>
                <div>
                  <strong>{student.name.split(' ')[0]} hasn't been active for {inactiveDays} days.</strong>
                  {' '}Last seen {fmtDate(lastSeen)}.
                </div>
              </div>
            )}

            <div className={styles.overviewGrid}>
              <div className={styles.card}>
                <div className={styles.cardTitle}>Course progress</div>
                {courses.length === 0
                  ? <div className={styles.empty}>No courses enrolled.</div>
                  : courses.map((c, i) => (
                    <div key={i} className={styles.progressItem}>
                      <div className={styles.progressHeader}>
                        <span className={styles.progressName}>{icon(c.category)} {c.title}</span>
                        <span className={styles.progressPct}>{c.percentComplete}%</span>
                      </div>
                      <ProgressBar value={c.percentComplete} complete={c.percentComplete === 100} />
                      <div className={styles.progressMeta}>
                        <span>{fmtTime(c.totalTimeSpent)}</span>
                        <span>Last active {fmtDate(c.lastActivity)}</span>
                      </div>
                    </div>
                  ))
                }
              </div>

              <div>
                <div className={styles.card} style={{ marginBottom: 12 }}>
                  <div className={styles.cardTitle}>Breakdown</div>
                  <div className={styles.breakdown}>
                    <div className={styles.breakItem} style={{ background: '#d6f0df' }}>
                      <div className={styles.breakVal} style={{ color: '#145c30' }}>{completedCourses.length}</div>
                      <div className={styles.breakLabel}>Completed</div>
                    </div>
                    <div className={styles.breakItem} style={{ background: '#dbeafe' }}>
                      <div className={styles.breakVal} style={{ color: '#1e40af' }}>{inProgressCourses.length}</div>
                      <div className={styles.breakLabel}>In progress</div>
                    </div>
                    <div className={styles.breakItem} style={{ background: '#e8e6de' }}>
                      <div className={styles.breakVal} style={{ color: '#3d3d3a' }}>{notStartedCourses.length}</div>
                      <div className={styles.breakLabel}>Not started</div>
                    </div>
                  </div>
                </div>

                {inProgressCourses.length > 0 && (
                  <div className={styles.card} style={{ marginBottom: 12 }}>
                    <div className={styles.cardTitle}>Recently active</div>
                    {inProgressCourses
                      .sort((a, b) => new Date(b.lastActivity || 0) - new Date(a.lastActivity || 0))
                      .slice(0, 3)
                      .map((c, i) => (
                        <div key={i} className={styles.recentRow}>
                          <span style={{ fontSize: 18 }}>{icon(c.category)}</span>
                          <div>
                            <div className={styles.recentTitle}>{c.title}</div>
                            <div className={styles.recentMeta}>{c.percentComplete}% · {fmtDate(c.lastActivity)}</div>
                          </div>
                        </div>
                      ))
                    }
                  </div>
                )}

                {avgScore !== null && (
                  <div className={styles.card}>
                    <div className={styles.cardTitle}>Assessment average</div>
                    <div className={styles.scoreDisplay}>
                      <div className={styles.scoreNum}
                        style={{ color: avgScore >= 70 ? '#145c30' : avgScore >= 50 ? '#7c4e00' : '#7a1a1a' }}>
                        {avgScore}%
                      </div>
                      <div className={styles.scoreSub}>across {allScores.length} assessment{allScores.length !== 1 ? 's' : ''}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Courses ── */}
        {tab === 'courses' && (
          <div>
            <div className={styles.courseList}>
              {courses.map((c, i) => (
                <div key={i} className={styles.courseCard}>
                  <div className={styles.courseCardLeft}>
                    <span style={{ fontSize: 28, flexShrink: 0 }}>{icon(c.category)}</span>
                    <div>
                      <div className={styles.courseCardTitle}>{c.title}</div>
                      <div className={styles.courseCardMeta}>
                        Last active {fmtDate(c.lastActivity)} · {fmtTime(c.totalTimeSpent)} spent
                      </div>
                      <div style={{ marginTop: 8, maxWidth: 260 }}>
                        <ProgressBar value={c.percentComplete} complete={c.percentComplete === 100} />
                      </div>
                    </div>
                  </div>
                  <div className={styles.courseCardRight}>
                    <div className={styles.courseCardPct}>{c.percentComplete}%</div>
                    <span className={styles.courseStatusPill} style={
                      c.percentComplete === 100 ? { background: '#d6f0df', color: '#145c30' } :
                      c.percentComplete > 0     ? { background: '#dbeafe', color: '#1e40af' } :
                                                  { background: '#e8e6de', color: '#3d3d3a' }
                    }>
                      {c.percentComplete === 100 ? 'Completed' : c.percentComplete > 0 ? 'In progress' : 'Not started'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {notStartedCourses.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <div className={styles.sectionLabel}>Newly enrolled — not started yet</div>
                {notStartedCourses.map((c, i) => (
                  <div key={i} className={styles.courseCard} style={{ background: '#f5f8fe', borderColor: '#bcd0f5' }}>
                    <div className={styles.courseCardLeft}>
                      <span style={{ fontSize: 28, flexShrink: 0 }}>{icon(c.category)}</span>
                      <div>
                        <div className={styles.courseCardTitle}>{c.title}</div>
                        <div className={styles.courseCardMeta}>Enrolled but no lessons started</div>
                      </div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#1e40af', background: '#dbeafe', padding: '3px 10px', borderRadius: 99 }}>New</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Activity ── */}
        {tab === 'activity' && (
          <div>
            <div className={styles.card} style={{ marginBottom: 14 }}>
              <div className={styles.cardTitle}>Daily activity — last 30 days</div>
              {timeSeries
                ? <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={timeSeries} margin={{ top: 4, right: 0, left: -28, bottom: 0 }} barCategoryGap="25%">
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9e9d97' }} tickFormatter={d => d.slice(5)} interval={4} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#9e9d97' }} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(0,0,0,0.03)' }} />
                      <Bar dataKey="duration" radius={[3, 3, 0, 0]}>
                        {timeSeries.map((e, i) => <Cell key={i} fill={e.duration > 0 ? '#111110' : '#e0ddd4'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                : <div className={styles.empty}>Loading activity data...</div>
              }
            </div>

            <div className={styles.card}>
              <div className={styles.cardTitle}>Activity per course</div>
              {courses.map((c, i) => (
                <div key={i} className={styles.activityRow}>
                  <span style={{ fontSize: 20, flexShrink: 0 }}>{icon(c.category)}</span>
                  <div className={styles.activityInfo}>
                    <div className={styles.activityTitle}>{c.title}</div>
                    <div className={styles.activityMeta}>Last active {fmtDate(c.lastActivity)}</div>
                  </div>
                  <div className={styles.activityStats}>
                    <span className={styles.activityTime}>{fmtTime(c.totalTimeSpent)}</span>
                    <span className={styles.activityPct}>{c.percentComplete}% done</span>
                  </div>
                  <div className={styles.activityAgo} style={
                    !c.lastActivity              ? { color: '#9e9d97' } :
                    daysSince(c.lastActivity) < 7  ? { color: '#145c30' } :
                    daysSince(c.lastActivity) < 14 ? { color: '#7c4e00' } :
                                                     { color: '#7a1a1a' }
                  }>
                    {!c.lastActivity ? 'Never'
                      : daysSince(c.lastActivity) < 1 ? 'Today'
                      : `${daysSince(c.lastActivity)}d ago`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Assessments ── */}
        {tab === 'assessments' && (
          <div>
            {allScores.length === 0 ? (
              <div className={styles.card}>
                <div className={styles.empty} style={{ padding: '40px 20px', textAlign: 'center' }}>
                  <div style={{ fontSize: 36, marginBottom: 12, opacity: 0.4 }}>📝</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>No assessments yet</div>
                  <div style={{ fontSize: 13 }}>{student.name.split(' ')[0]} hasn't completed any quizzes.</div>
                </div>
              </div>
            ) : (
              <>
                <div className={styles.scoreCards}>
                  {[
                    { label: 'Average score',  val: `${avgScore}%`,                                       color: avgScore >= 70 ? '#145c30' : '#7c4e00' },
                    { label: 'Highest score',  val: `${Math.max(...allScores.map(s => s.score))}%`,       color: '#145c30' },
                    { label: 'Lowest score',   val: `${Math.min(...allScores.map(s => s.score))}%`,       color: '#7a1a1a' },
                    { label: 'Total taken',    val: allScores.length },
                  ].map((s, i) => (
                    <div key={i} className={styles.scoreCard}>
                      <div className={styles.scoreCardVal} style={s.color ? { color: s.color } : {}}>{s.val}</div>
                      <div className={styles.scoreCardLabel}>{s.label}</div>
                    </div>
                  ))}
                </div>

                <div className={styles.card}>
                  <div className={styles.cardTitle}>Assessment results</div>
                  {allScores.map((s, i) => (
                    <div key={i} className={styles.assessRow}>
                      <div className={styles.assessInfo}>
                        <div className={styles.assessLesson}>{s.lessonTitle}</div>
                        <div className={styles.assessCourse}>{s.courseTitle}</div>
                      </div>
                      <div className={styles.assessRight}>
                        <div className={styles.scoreBar}>
                          <div className={styles.scoreBarFill} style={{
                            width: `${s.score}%`,
                            background: s.score >= 70 ? '#1e7e44' : s.score >= 50 ? '#c87000' : '#a02020'
                          }} />
                        </div>
                        <span className={styles.assessScore} style={{
                          color: s.score >= 70 ? '#145c30' : s.score >= 50 ? '#7c4e00' : '#7a1a1a'
                        }}>
                          {s.score}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

      </div>
    </div>
  )
}