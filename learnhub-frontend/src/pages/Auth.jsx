import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/UI'
import styles from './Auth.module.css'

export default function Auth() {
  const [isRegister, setIsRegister] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      if (isRegister) {
        await register(form.name, form.email, form.password, form.role)
      } else {
        await login(form.email, form.password)
      }
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logoWrap}>
          <div className={styles.logoIcon}>🎓</div>
          <h1>LearnHub</h1>
          <p>{isRegister ? 'Create your account' : 'Sign in to your dashboard'}</p>
        </div>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className={styles.group}>
              <label>Full Name</label>
              <input value={form.name} onChange={set('name')} placeholder="Your name" required />
            </div>
          )}
          <div className={styles.group}>
            <label>Email</label>
            <input type="email" value={form.email} onChange={set('email')} placeholder="you@email.com" required />
          </div>
          <div className={styles.group}>
            <label>Password</label>
            <input type="password" value={form.password} onChange={set('password')} placeholder="••••••••" required />
          </div>
          {isRegister && (
            <div className={styles.group}>
              <label>Role</label>
              <select value={form.role} onChange={set('role')}>
                <option value="student">Student</option>
                <option value="mentor">Mentor</option>
              </select>
            </div>
          )}
          {error && <div className={styles.error}>{error}</div>}
          <Button type="submit" variant="primary" size="lg" disabled={loading} style={{ width: '100%', marginTop: 8 }}>
            {loading ? 'Please wait...' : isRegister ? '🚀 Create Account' : '→ Sign In'}
          </Button>
        </form>

        <div className={styles.toggle}>
          {isRegister ? 'Already have an account? ' : 'New here? '}
          <span onClick={() => { setIsRegister(!isRegister); setError('') }}>
            {isRegister ? 'Sign in' : 'Create account'}
          </span>
        </div>

        <div className={styles.demo}>
          <strong>Demo accounts:</strong><br />
          Student: aanya@student.dev / student123<br />
          Mentor: priya@learnhub.dev / mentor123
        </div>
      </div>
    </div>
  )
}
