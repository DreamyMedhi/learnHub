import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Avatar } from './UI'
import styles from './Layout.module.css'

const studentNav = [
  { to: '/dashboard',  label: 'Dashboard' },
  { to: '/courses',    label: 'Courses' },
  { to: '/ai',         label: 'AI Coach' },
]

const mentorNav = [
  { to: '/dashboard',  label: 'Dashboard' },
  { to: '/courses',    label: 'Courses' },
  { to: '/mentor-ai',  label: 'AI Coach' },
]

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const nav = user?.role === 'mentor' ? mentorNav : studentNav

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className={styles.app}>
      <aside className={styles.sidebar}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>L</div>
          <div>
            <div className={styles.logoText}>LearnHub</div>
            <div className={styles.logoSub}>Learning platform</div>
          </div>
        </div>

        <nav className={styles.nav}>
          <div className={styles.navSection}>Menu</div>
          {nav.map(n => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.active : ''}`
              }
            >
              <div className={styles.navDot} />
              {n.label}
            </NavLink>
          ))}
          <div className={styles.navSection}>Account</div>
          <div className={styles.navItem} onClick={handleLogout}>
            <div className={styles.navDot} />
            Sign out
          </div>
        </nav>

        <div className={styles.userBlock}>
          <Avatar name={user?.name} size={30} />
          <div className={styles.userInfo}>
            <div className={styles.userName}>
              {user?.name?.split(' ')[0]} {user?.name?.split(' ')[1]?.[0]}.
            </div>
            <div className={styles.userRole}>{user?.role}</div>
          </div>
        </div>
      </aside>

      <div className={styles.main}>
        {children}
      </div>
    </div>
  )
}