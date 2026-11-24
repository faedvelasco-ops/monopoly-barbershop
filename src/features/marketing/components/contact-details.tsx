import type { ContactInfo } from "@/features/catalog/types";

const linkClass = "text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-accent";

export function ContactDetails({ contact }: { contact: ContactInfo }) {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.mapsQuery)}`;

  return (
    <dl className="grid gap-6 sm:grid-cols-2">
      <div>
        <dt className="text-xs tracking-[0.2em] text-subtle uppercase">Dirección</dt>
        <dd className="mt-2">
          <address className="not-italic">
            {contact.addressLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={`mt-2 inline-block text-sm ${linkClass}`}>
            Cómo llegar<span className="sr-only"> (abre Google Maps en otra pestaña)</span>
          </a>
        </dd>
      </div>
      <div>
        <dt className="text-xs tracking-[0.2em] text-subtle uppercase">Teléfono</dt>
        <dd className="mt-2">
          <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className={linkClass}>
            {contact.phone}
          </a>
        </dd>
      </div>
      <div>
        <dt className="text-xs tracking-[0.2em] text-subtle uppercase">WhatsApp</dt>
        <dd className="mt-2">
          <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className={linkClass}>
            Escríbenos<span className="sr-only"> por WhatsApp (abre en otra pestaña)</span>
          </a>
        </dd>
      </div>
      <div>
        <dt className="text-xs tracking-[0.2em] text-subtle uppercase">Instagram</dt>
        <dd className="mt-2">
          <a
            href={`https://instagram.com/${contact.instagram}`}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            @{contact.instagram}
          </a>
        </dd>
      </div>
    </dl>
  );
}
