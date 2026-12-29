"use client";

import { ChevronsUpDown, LogOut } from "lucide-react";
import { useTransition } from "react";

import { RailTooltip } from "@/components/shell/rail-tooltip";
import { ThemeSubMenu } from "@/components/shell/theme-picker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/lib/auth/actions";

/**
 * The foot of the sidebar: who is signed in. Opens a menu with the color themes and Sign out.
 * On the slim tablet rail only the initials show.
 */
export function AccountMenu({ label, email, initials }: { label: string; email: string; initials: string }) {
  const [leaving, startLeaving] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account: ${label}`}
        disabled={leaving}
        className="group relative flex h-11 w-11 shrink-0 items-center gap-2.5 rounded-full text-left transition outline-none hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] disabled:opacity-60 data-[state=open]:bg-sunken lg:h-13 lg:w-full lg:rounded-lg lg:px-2.5"
      >
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[13px] font-bold text-foreground lg:size-8 lg:text-xs"
        >
          {initials}
        </span>
        <span aria-hidden className="hidden min-w-0 flex-1 truncate text-sm font-semibold lg:block">
          {leaving ? "Signing out…" : label}
        </span>
        <ChevronsUpDown className="hidden size-4 shrink-0 text-muted-foreground lg:block" aria-hidden />
        <RailTooltip className="lg:hidden">{label}</RailTooltip>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-56 lg:w-(--radix-dropdown-menu-trigger-width)">
        <DropdownMenuLabel className="flex flex-col gap-0.5 px-2.5 py-2">
          <span className="truncate text-sm font-semibold text-foreground">{label}</span>
          {email !== label && <span className="truncate">{email}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ThemeSubMenu />
        <DropdownMenuItem
          className="h-11 gap-2.5 px-2.5 font-semibold"
          onSelect={() => startLeaving(() => signOut())}
        >
          <LogOut className="size-5 text-muted-foreground" aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
