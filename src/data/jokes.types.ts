export enum JokeTypes {
  dad = 'dad',
  cheesy = 'cheesy',
  long = 'long',
  chuckNorris = 'chuckNorris',
}

export interface Joke {
  jokeType: JokeTypes
  joke: string
  // Racier jokes stay out of professional mode; absent means safe everywhere.
  funMode?: boolean
}

export const jokeTypeLabels: Record<JokeTypes, string> = {
  [JokeTypes.dad]: 'Dad',
  [JokeTypes.cheesy]: 'Cheesy',
  [JokeTypes.long]: 'Long',
  [JokeTypes.chuckNorris]: 'Chuck Norris',
}
