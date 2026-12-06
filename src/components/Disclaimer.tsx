import styles from './Disclaimer.module.css'

export const DISCLAIMER_TEXT = 'このアプリは記録と目安の確認用です。診断・治療の判断は医師に相談してください。'

export function Disclaimer() {
  return (
    <p className={styles.disclaimer} role="note">
      {DISCLAIMER_TEXT}
    </p>
  )
}
