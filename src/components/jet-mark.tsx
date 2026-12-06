import Image from 'next/image';

export function JetMark() {
  return (
    <Image
      className="brandmark"
      src="/branding/jet-mascot.webp"
      alt=""
      width={64}
      height={64}
      sizes="64px"
    />
  );
}
