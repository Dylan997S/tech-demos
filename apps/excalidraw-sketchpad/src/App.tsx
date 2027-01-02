import { TooltipProvider } from "@/components/ui/tooltip"
import { Studio } from "@/components/Studio"

export default function App() {
  return (
    <TooltipProvider>
      <Studio />
    </TooltipProvider>
  )
}
