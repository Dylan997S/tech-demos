export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const bytesPerSample = 2
  const blockAlign = bytesPerSample
  const buffer = new ArrayBuffer(44 + samples.length * bytesPerSample)
  const view = new DataView(buffer)

  writeString(view, 0, "RIFF")
  view.setUint32(4, 36 + samples.length * bytesPerSample, true)
  writeString(view, 8, "WAVE")
  writeString(view, 12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true)
  writeString(view, 36, "data")
  view.setUint32(40, samples.length * bytesPerSample, true)

  let offset = 44
  for (let i = 0; i < samples.length; i += 1) {
    const clipped = Math.max(-1, Math.min(1, samples[i] ?? 0))
    view.setInt16(offset, clipped < 0 ? clipped * 0x8000 : clipped * 0x7fff, true)
    offset += 2
  }

  return buffer
}

export function wavBlob(samples: Float32Array, sampleRate: number): Blob {
  return new Blob([encodeWav(samples, sampleRate)], { type: "audio/wav" })
}

export function concatAudio(chunks: Float32Array[], gapSamples = 0): Float32Array {
  const gap = Math.max(0, gapSamples)
  const total =
    chunks.reduce((sum, chunk) => sum + chunk.length, 0) +
    Math.max(0, chunks.length - 1) * gap
  const output = new Float32Array(total)
  let offset = 0
  chunks.forEach((chunk, index) => {
    output.set(chunk, offset)
    offset += chunk.length
    if (index < chunks.length - 1) offset += gap
  })
  return output
}

export function peaksFromSamples(samples: Float32Array, buckets = 160): number[] {
  if (samples.length === 0) return Array.from({ length: buckets }, () => 0)
  const size = Math.max(1, Math.floor(samples.length / buckets))
  const peaks: number[] = []
  for (let i = 0; i < buckets; i += 1) {
    const start = i * size
    const end = Math.min(samples.length, start + size)
    let peak = 0
    for (let j = start; j < end; j += 1) {
      const value = Math.abs(samples[j] ?? 0)
      if (value > peak) peak = value
    }
    peaks.push(peak)
  }
  return peaks
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function writeString(view: DataView, offset: number, value: string) {
  for (let i = 0; i < value.length; i += 1) {
    view.setUint8(offset + i, value.charCodeAt(i))
  }
}
