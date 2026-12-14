import { photonField } from './photonField.js'
const field = photonField()
let part
do part = field.next()
while (!part.done)
self.postMessage(part.value, [part.value.buffer])
