import { cn } from "@/lib/utils";

/** The student's test submission link. Anything that is not http(s) is not rendered. */
export function TestLink({ href, className }: { href?: string | null; className?: string }) {
  if (!href || !/^https?:\/\//i.test(href)) return null;
  return (
    <p className={cn("text-sm", className)}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-primary hover:underline"
      >
        Link nộp bài test
      </a>
    </p>
  );
}
