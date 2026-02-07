import ToggleableSection from '../../../../../components/ToggleableSection/ToggleableSection'
import styles from './TicTacToeInstructions.module.scss'

const TicTacToeInstructions = () => {
  return (
    <ToggleableSection title="Game Instructions & Details">
      <p>
        This is a 4x4x4 (3D) version of tic tac toe. You must take turns choosing a square, and try
        to get 4 in a row in any direction: rows, columns, verticals, or diagonals across the cube.
      </p>
      <p>
        4 in a rows can be formed on a single face, like normal Tic Tac Toe, such as (although only
        one of these at a time):
      </p>
      <div className={styles.gridExample}>
        <pre>
          X| | | {'\n'}
          -------{'\n'}
          X| | | {'\n'}
          -------{'\n'}
          X| | | {'\n'}
          -------{'\n'}
          X| | |{' '}
        </pre>
        <pre>
          X|X|X|X{'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
        <pre>
          X| | | {'\n'}
          -------{'\n'} |X| | {'\n'}
          -------{'\n'} | |X| {'\n'}
          -------{'\n'} | | |X
        </pre>
        <pre>
          {' '}
          | | |X{'\n'}
          -------{'\n'} | |X| {'\n'}
          -------{'\n'} |X| | {'\n'}
          -------{'\n'}
          X| | |{' '}
        </pre>
      </div>
      <p>
        However, 4 in a rows can also be formed across different layers. If you imagine all 4 layers
        on top of each other (forming a cube), then anything that would be a 4-long line in the
        grid, is valid here. Some example include:
      </p>
      <p>1. The same spot, across the 4 layers</p>
      <div className={styles.gridExample}>
        <pre>
          X| | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
        <pre>
          X| | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
        <pre>
          X| | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
        <pre>
          X| | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
      </div>
      <p>2. Moving along an edge, from the left to the right</p>
      <div className={styles.gridExample}>
        <pre>
          X| | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
        <pre>
          {' '}
          |X| | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
        <pre>
          {' '}
          | |X| {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
        <pre>
          {' '}
          | | |X{'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
      </div>
      <p>3. Moving along a diagonal, from the bottom right to the top left</p>
      <div className={styles.gridExample}>
        <pre>
          {' '}
          | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |X
        </pre>
        <pre>
          {' '}
          | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | |X| {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
        <pre>
          {' '}
          | | | {'\n'}
          -------{'\n'} |X| | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
        <pre>
          X| | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
      </div>
      <p>4. Moving along the back edge, from the bottom up</p>
      <div className={styles.gridExample}>
        <pre>
          {' '}
          | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |X
        </pre>
        <pre>
          {' '}
          | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |X{'\n'}
          -------{'\n'} | | |{' '}
        </pre>
        <pre>
          {' '}
          | | | {'\n'}
          -------{'\n'} | | |X{'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
        <pre>
          {' '}
          | | |X{'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | | {'\n'}
          -------{'\n'} | | |{' '}
        </pre>
      </div>
    </ToggleableSection>
  )
}

export default TicTacToeInstructions
