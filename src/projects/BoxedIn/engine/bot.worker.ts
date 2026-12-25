// Runs the bots off the main thread, so the page stays smooth while the hard tier plays its options forward.

import { answerBot, isBotRequest } from './bot-protocol'

self.onmessage = (event: MessageEvent<unknown>) => {
  if (!isBotRequest(event.data)) return
  self.postMessage(answerBot(event.data))
}
