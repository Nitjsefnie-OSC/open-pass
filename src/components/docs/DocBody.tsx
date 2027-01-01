"use client";

/** A written page. Its copy buttons come with the HTML, so one listener serves them all. */
export function DocBody({ html }: { html: string }) {
  return (
    <div
      className="words"
      onClick={async (e) => {
        const button = (e.target as HTMLElement).closest<HTMLButtonElement>(".doc-code > button");
        if (!button) return;
        await navigator.clipboard.writeText(button.parentElement?.querySelector("code")?.textContent ?? "");
        button.textContent = "Copied";
        setTimeout(() => { button.textContent = "Copy"; }, 1800);
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
