import Image from "next/image";

export default function Wordmark() {
  return (
    <span className="wordmark" dir="ltr">
      <Image
        src="/brand/codoven-icon.svg"
        className="wordmark-icon"
        width={1532}
        height={1124}
        alt=""
        aria-hidden="true"
        loading="eager"
        unoptimized
      />
      <span>codoven</span>
    </span>
  );
}
