import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

/** Logo + business name linking home. The logo is decorative here: the name is the link text. */
export function Brand({ className, logoClassName }: { className?: string; logoClassName?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-3 font-display tracking-tight", className)}>
      <Image
        src={siteConfig.logo.src}
        width={siteConfig.logo.width}
        height={siteConfig.logo.height}
        alt=""
        className={cn("size-9 shrink-0 rounded-full", logoClassName)}
      />
      <span>{siteConfig.name}</span>
    </Link>
  );
}
