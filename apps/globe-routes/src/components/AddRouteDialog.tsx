import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CARRIERS, type CarrierId, type Region } from "@/data/shipments"

export interface CustomRouteInput {
  city: string
  country: string
  region: Region
  lat: number
  lng: number
  carrier: CarrierId
}

interface AddRouteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (input: CustomRouteInput) => void
}

const REGIONS: Region[] = [
  "North America",
  "Europe",
  "Latin America",
  "Oceania",
]

export function AddRouteDialog({ open, onOpenChange, onAdd }: AddRouteDialogProps) {
  const [city, setCity] = useState("Wellington")
  const [country, setCountry] = useState("New Zealand")
  const [region, setRegion] = useState<Region>("Oceania")
  const [lat, setLat] = useState("-41.2866")
  const [lng, setLng] = useState("174.7756")
  const [carrier, setCarrier] = useState<CarrierId>("express")
  const [error, setError] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const parsedLat = Number(lat)
    const parsedLng = Number(lng)
    if (!city.trim() || !country.trim()) {
      setError("City and country are required.")
      return
    }
    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setError("Latitude must be between -90 and 90.")
      return
    }
    if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setError("Longitude must be between -180 and 180.")
      return
    }
    onAdd({
      city: city.trim(),
      country: country.trim(),
      region,
      lat: parsedLat,
      lng: parsedLng,
      carrier,
    })
    setError(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="add-route-dialog">
        <DialogHeader>
          <DialogTitle>Add simulated route</DialogTitle>
          <DialogDescription>
            Creates a fictional wholesale lane from the Shenzhen hub. Nothing is
            sent to a carrier or stored on a server.
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-3" onSubmit={submit}>
          <div className="grid gap-1.5">
            <Label htmlFor="custom-city">Destination city</Label>
            <Input
              id="custom-city"
              data-testid="custom-city"
              value={city}
              onChange={(event) => setCity(event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="custom-country">Country</Label>
            <Input
              id="custom-country"
              data-testid="custom-country"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="custom-lat">Latitude</Label>
              <Input
                id="custom-lat"
                data-testid="custom-lat"
                value={lat}
                onChange={(event) => setLat(event.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="custom-lng">Longitude</Label>
              <Input
                id="custom-lng"
                data-testid="custom-lng"
                value={lng}
                onChange={(event) => setLng(event.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Region</Label>
            <Select value={region} onValueChange={(value) => setRegion(value as Region)}>
              <SelectTrigger className="w-full" data-testid="custom-region">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Carrier</Label>
            <Select
              value={carrier}
              onValueChange={(value) => setCarrier(value as CarrierId)}
            >
              <SelectTrigger className="w-full" data-testid="custom-carrier">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CARRIERS.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="submit" data-testid="submit-custom-route">
              Add route
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
