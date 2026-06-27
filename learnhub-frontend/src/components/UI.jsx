import styles from './UI.module.css'

export function Spinner() {
  return <div className={styles.spinner} />
}

export function Card({ children, className = '' }) {
  return <div className={`${styles.card} ${className}`}>{children}</div>
}

export function Badge({ children, variant = 'default' }) {
  return <span className={`${styles.badge} ${styles[variant]}`}>{children}</span>
}

export function Button({ children, variant = 'primary', size = 'md', onClick, disabled, type = 'button', style }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={style}
      className={`${styles.btn} ${styles[`btn_${variant}`]} ${styles[`btn_${size}`]}`}
    >
      {children}
    </button>
  )
}

export function ProgressBar({ value, complete }) {
  return (
    <div className={styles.track}>
      <div
        className={`${styles.fill} ${complete ? styles.fillComplete : ''}`}
        style={{ width: `${value}%` }}
      />
    </div>
  )
}

export function Avatar({ name, size = 36 }) {
  const initials = (name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
  return (
    <div className={styles.avatar} style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initials}
    </div>
  )
}

export function EmptyState({ icon, title, description }) {
  return (
    <div className={styles.empty}>
      <div className={styles.emptyIcon}>{icon}</div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
    </div>
  )
}

export function Toast({ message }) {
  if (!message) return null
  return <div className={styles.toast}>{message}</div>
}
