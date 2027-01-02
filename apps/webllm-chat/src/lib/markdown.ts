import type { ChatMessage } from "@/lib/storage"

export function chatToMarkdown(messages: ChatMessage[], modelLabel: string) {
  const lines = [
    "# Local WebGPU LLM Chat",
    "",
    `- Model: ${modelLabel}`,
    `- Exported: ${new Date().toISOString()}`,
    "",
  ]

  if (messages.length === 0) {
    lines.push("_No messages yet._", "")
    return lines.join("\n")
  }

  for (const message of messages) {
    lines.push(`## ${message.role === "user" ? "You" : "Assistant"}`, "")
    lines.push(message.content.trim() || "_(empty)_", "")
  }

  return lines.join("\n")
}

export function downloadMarkdown(filename: string, markdown: string) {
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
