import styles from "./story-background.module.css"

type Props = {
  variant?: "full" | "text"
}

export function StoryBackground({ variant = "full" }: Props) {
  return (
    <div aria-hidden="true" className={styles.root} data-variant={variant}>
      <div className={`${styles.arc} ${styles.arcTop}`} />
      <div className={`${styles.arc} ${styles.arcBottom}`} />
      <div className={styles.ribbon} />
      <div className={styles.grain} />
    </div>
  )
}
