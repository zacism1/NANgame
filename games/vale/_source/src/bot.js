import { reply } from './chess.js'
self.onmessage = ({ data }) => self.postMessage(reply(data))
