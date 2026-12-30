import { Link } from 'react-router-dom'
import { routePaths } from '../../routes/routes.paths'
import styles from './BackHome.module.scss'

/** The way out of a page that isn't really a page, such as the 404 or the teapot. */
export function BackHome() {
  return (
    <Link to={routePaths.home} className={styles.button}>
      Back to home
    </Link>
  )
}
