import * as T from 'three'
import { N, loop, photonField } from './photonField.js'

export function* lightPool(job) {
  // The worker starts alongside the room builder. A blocked worker uses
  // the exact same algorithm in incremental slices on the main thread.
  while (job?.pending) yield
  const bytes = job?.bytes || (yield* photonField())
  const texture = new T.Data3DTexture(bytes, N, N, loop)
  texture.wrapR = texture.wrapT = texture.wrapS = T.RepeatWrapping
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.format = T.RedFormat
  texture.needsUpdate = true
  return texture
}
