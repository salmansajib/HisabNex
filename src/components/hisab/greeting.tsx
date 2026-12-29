import { LogoMark } from "@/components/brand/logo";
import { AccountSlot } from "@/components/shell/account-slot";
import { getFirstName, getGreeting } from "@/lib/greeting";
import { pageHeader } from "@/lib/ui";

/**
 * The top of Home: the date and a greeting that follows the time of day.
 * The logo mark leads it, and from `md` up the account menu ends it.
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
    <header className={pageHeader}>
      <LogoMark className="h-9 w-auto shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-[18px] font-medium text-muted-foreground">
          <span className="md:hidden">{shortDate}</span>
          <span className="hidden md:inline">{longDate}</span>
        </p>
        <h1 className="truncate text-xl leading-[26px] font-bold tracking-tight md:text-2xl md:leading-8">
          {firstName ? `${greeting}, ${firstName}` : greeting}
        </h1>
      </div>
      <AccountSlot />
    </header>
  );
}
