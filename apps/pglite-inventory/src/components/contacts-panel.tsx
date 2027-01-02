import { Pencil, Plus, Search, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Contact } from "@/lib/types"

type ContactsPanelProps = {
  contacts: Contact[]
  search: string
  onSearchChange: (value: string) => void
  onAdd: () => void
  onEdit: (contact: Contact) => void
  onDelete: (contact: Contact) => void
}

export function ContactsPanel({
  contacts,
  search,
  onSearchChange,
  onAdd,
  onEdit,
  onDelete,
}: ContactsPanelProps) {
  const query = search.trim().toLowerCase()
  const visible = contacts.filter((contact) => {
    if (!query) return true
    return [contact.name, contact.company, contact.email, contact.city ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(query)
  })

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            data-testid="contact-search"
            className="pl-8"
            placeholder="Search contacts or companies"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
        <Button type="button" data-testid="add-contact" onClick={onAdd}>
          <Plus />
          Add contact
        </Button>
      </div>
      <div className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>City</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  No contacts match this search.
                </TableCell>
              </TableRow>
            ) : (
              visible.map((contact) => (
                <TableRow key={contact.id} data-testid={`contact-row-${contact.email}`}>
                  <TableCell>
                    <div className="font-medium">{contact.name}</div>
                    {contact.notes ? (
                      <div className="max-w-sm truncate text-xs text-muted-foreground">{contact.notes}</div>
                    ) : null}
                  </TableCell>
                  <TableCell>{contact.company}</TableCell>
                  <TableCell>{contact.email}</TableCell>
                  <TableCell>{contact.city ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        data-testid={`edit-contact-${contact.email}`}
                        onClick={() => onEdit(contact)}
                        aria-label={`Edit ${contact.name}`}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        data-testid={`delete-contact-${contact.email}`}
                        onClick={() => onDelete(contact)}
                        aria-label={`Delete ${contact.name}`}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground" data-testid="contact-count">
        Showing {visible.length} of {contacts.length} contacts
      </p>
    </div>
  )
}
