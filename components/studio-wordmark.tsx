import Image from "next/image";

export function StudioWordmark({ inverse = false }: { inverse?: boolean }) {
  return (
    <Image
      className="studio-logo-image"
      src={inverse ? "/wordmark-inverse.svg" : "/wordmark.svg"}
      width={215}
      height={43}
      alt="Fullframe Studio"
      unoptimized
    />
  );
}
