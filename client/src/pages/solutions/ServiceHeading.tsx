import { inkClass, ledeClass, titleClass, type ChapterTone } from "@/components/site/chapters";

/** Short service sections already have context from the page navigation.
 * Keep their headings level with the neighboring descriptions. */
export function ServiceHeading({tone, title, lede}: {
  tone: ChapterTone;
  title: string;
  lede?: string;
}) {
  return (
    <div className={lede ? "mb-8 grid gap-5 md:mb-10 lg:grid-cols-2 lg:items-start lg:gap-12" : "mb-8 md:mb-10"}>
      <h2 className={`${titleClass} ${inkClass(tone)} max-w-[24ch] text-balance`}>{title}</h2>
      {lede && <p className={`${ledeClass(tone)} max-w-[60ch]`}>{lede}</p>}
    </div>
  );
}
