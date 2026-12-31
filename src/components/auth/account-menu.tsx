"use client";

import { LogOut } from "lucide-react";

import { useSignOut } from "@/components/auth/sign-out";
import { ThemeMenuItems } from "@/components/shell/theme-picker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * The end of a page's header: the initials of who is signed in. Opens a menu with their
 * email, light or dark, all themes and Sign out.
 */
export function AccountMenu({ label, email, initials }: { label: string; email: string; initials: string }) {
  const { start, leaving, blocked, warning } = useSignOut();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={leaving ? "Signing out…" : `Account: ${label}`}
          disabled={leaving}
          className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-[13px] font-bold text-foreground transition outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.94] disabled:opacity-60 hover:brightness-95 dark:hover:brightness-125"
        >
          {initials}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="w-56">
          <DropdownMenuLabel className="flex flex-col gap-0.5 px-2.5 py-2">
            <span className="truncate text-sm font-semibold text-foreground">{label}</span>
            {email !== label && <span className="truncate">{email}</span>}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <ThemeMenuItems />
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="h-11 gap-2.5 px-2.5 font-semibold"
            disabled={blocked}
            onSelect={start}
          >
            <LogOut className="size-5 text-muted-foreground" aria-hidden />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {warning}
    </>
  );
}
