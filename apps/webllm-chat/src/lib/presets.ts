export type PromptPreset = {
  id: string
  title: string
  prompt: string
}

export const PROMPT_PRESETS: PromptPreset[] = [
  {
    id: "ceramic-beads",
    title: "Rewrite Ceramic Bead Listing Copy",
    prompt: `Rewrite this fictional marketplace listing so it sounds warm, specific, and ready to publish. Keep it under 90 words.

Title: Harbor Clay Ceramic Beads — Mixed Strand
Notes: handmade look, ocean glaze, 8mm rounds, 16 inch strand, pairs with linen shirts, gift for makers.`,
  },
  {
    id: "shipping-update",
    title: "Draft Polite Shipping Update",
    prompt: `Draft a short, polite shipping update for a fictional customer named Mira Chen. Order HB-20418 (two ceramic bead strands) left the studio today via Northline Ground. Tracking: NL-88420177. Estimated arrival: Thursday. Offer a reply if the address needs a change. Keep the tone calm and human.`,
  },
  {
    id: "summarize-bullets",
    title: "Summarize Bullet Points",
    prompt: `Summarize these fictional studio notes into three tight bullet points a shop owner can scan in ten seconds:

- Saturday market sold 14 bead strands and 3 glaze sample kits.
- Two customers asked for a shorter 14-inch strand.
- Kiln shelf 2 needs a new cone 6 test tile before next firing.
- Instagram reel of the ocean glaze process reached 1.2k views.
- Linen pouch restock arrives Monday morning.`,
  },
  {
    id: "quantum-simple",
    title: "Explain Quantum Computing Simply",
    prompt: `Explain quantum computing simply for a curious shop owner with no physics background. Use one everyday analogy, avoid jargon, and finish with why it does not change tomorrow's packing list. Keep it under 120 words.`,
  },
]
