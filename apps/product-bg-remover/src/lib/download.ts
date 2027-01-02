export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function pngName(originalName: string) {
  const base = originalName.replace(/\.[^.]+$/, "")
  return `${base || "product"}-cutout.png`
}

export async function downloadSequentially(
  files: Array<{ blob: Blob; filename: string }>,
) {
  for (const file of files) {
    downloadBlob(file.blob, file.filename)
    await new Promise((resolve) => window.setTimeout(resolve, 250))
  }
}
