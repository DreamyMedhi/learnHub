import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { Badge, Button, ProgressBar, Spinner, Toast } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import styles from './CourseDetail.module.css'

const ICONS = { 'Data Science':'📊','Machine Learning':'🤖','Web Development':'🌐','Backend Development':'⚙️','AI Engineering':'🧠','DevOps':'🐳' }
const getIcon = c => ICONS[c] || '📚'
const fmtTime = m => { const h=Math.floor(m/60); return h>0?`${h}h ${m%60}m`:`${m}m` }

export default function CourseDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(() => { fetchData() }, [id])

  const fetchData = async () => {
    const res = await api.get(`/courses/${id}`)
    setData(res.data)
  }

  const handleEnroll = async () => {
    try {
      await api.post(`/courses/${id}/enroll`)
      showToast('✅ Enrolled!'); fetchData()
    } catch(e) { showToast('⚠️ ' + (e.response?.data?.message || 'Error')) }
  }

  const handleComplete = async (lessonId, duration) => {
    try {
      await api.put(`/courses/${id}/lessons/${lessonId}/complete`, { timeSpent: duration })
      showToast('🎉 Lesson completed!'); fetchData()
    } catch(e) { showToast('⚠️ ' + (e.response?.data?.message || 'Error')) }
  }

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000) }

  if (!data) return <Spinner />

  const { course, progress } = data
  const isEnrolled = !!progress

  return (
    <div className={styles.page}>
      <div className={styles.topbar}>
        <button className={styles.back} onClick={() => navigate('/courses')}>← Back to Courses</button>
      </div>

      <div className={styles.content}>
        {/* Hero */}
        <div className={styles.hero}>
          <div className={styles.heroIcon}>{getIcon(course.category)}</div>
          <div className={styles.heroBody}>
            <div className={styles.heroMeta}>
              <Badge variant="default">{course.category}</Badge>
              <Badge variant={course.difficulty}>{course.difficulty}</Badge>
            </div>
            <h1 className={styles.heroTitle}>{course.title}</h1>
            <p className={styles.heroDesc}>{course.description}</p>
            <div className={styles.heroStats}>
              <span>📖 {course.lessons.length} lessons</span>
              <span>⏱️ {fmtTime(course.totalDuration)}</span>
              {course.mentor && <span>👤 {course.mentor.name}</span>}
              {isEnrolled && <span>✅ {progress.percentComplete}% complete</span>}
            </div>
            {isEnrolled && (
              <div style={{marginTop:14,maxWidth:320}}>
                <ProgressBar value={progress.percentComplete} complete={progress.percentComplete===100} />
              </div>
            )}
            {!isEnrolled && user.role === 'student' && (
              <Button variant="success" size="md" onClick={handleEnroll} style={{marginTop:14}}>
                + Enroll in Course
              </Button>
            )}
          </div>
        </div>

        {/* Lessons */}
        <div className={styles.card}>
          <div className={styles.cardTitle}>📋 Course Lessons</div>
          {course.lessons.map((lesson, i) => {
            const lp = progress?.lessons?.find(l => l.lessonId === lesson._id || l.lessonId?.toString() === lesson._id?.toString())
            const done = lp?.completed
            return (
              <div key={lesson._id} className={`${styles.lessonRow} ${done ? styles.done : ''}`}>
                <div className={`${styles.lessonNum} ${done ? styles.numDone : ''}`}>
                  {done ? '✓' : i + 1}
                </div>
                <div className={styles.lessonInfo}>
                  <div className={styles.lessonTitle}>{lesson.title}</div>
                  {lesson.description && <div className={styles.lessonDesc}>{lesson.description}</div>}
                </div>
                <div className={styles.lessonDur}>{lesson.duration}m</div>
                {isEnrolled && user.role === 'student' && (
                  done
                    ? <span className={styles.doneLabel}>✅ Done</span>
                    : <Button variant="outline" size="sm" onClick={() => handleComplete(lesson._id, lesson.duration)}>
                        Mark Done
                      </Button>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <Toast message={toast} />
    </div>
  )
}
