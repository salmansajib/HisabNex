import { LogoMark } from "@/components/brand/logo";
import { AddEntryButton } from "@/components/quick-add/add-entry-button";
import { getFirstName, getGreeting } from "@/lib/greeting";

/**
 * Dashboard header: the date and a greeting that follows the time of day.
 * On phones the logo mark leads it and the tab bar adds entries; from `md` up the
 * sidebar carries the logo, and the add button sits on the right instead.
 */
export function Greeting({
  name,
  hour,
  shortDate,
  longDate,
}: {
  name: string | null;
  hour: number;
  shortDate: string;
  longDate: string;
}) {
  const greeting = getGreeting(hour);
  const firstName = getFirstName(name);
  return (
    <header className="flex min-h-11 items-center gap-3 md:justify-between">
      <LogoMark className="h-9 w-auto md:hidden" />
      <div className="min-w-0">
        <p className="text-[13px] leading-[18px] font-medium text-muted-foreground">
          <span className="md:hidden">{shortDate}</span>
          <span className="hidden md:inline">{longDate}</span>
        </p>
        <h1 className="truncate text-xl leading-[26px] font-bold tracking-tight md:text-2xl md:leading-8">
          {firstName ? `${greeting}, ${firstName}` : greeting}
        </h1>
      </div>
      <AddEntryButton className="hidden md:flex" />
    </header>
  );
}
