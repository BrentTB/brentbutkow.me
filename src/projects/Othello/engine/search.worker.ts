// Runs the hard tier's search off the main thread, so flip animations keep playing while it thinks.

import { answerSearch, isSearchRequest } from './search-protocol'

self.onmessage = (event: MessageEvent<unknown>) => {
  if (!isSearchRequest(event.data)) return
  self.postMessage(answerSearch(event.data))
}
