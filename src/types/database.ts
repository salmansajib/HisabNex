/**
 * Database types for HisabNex.
 *
 * Hand-written to match supabase/migrations/.
 * Once the Supabase project exists, regenerate with:
 *   npx supabase gen types typescript --project-id <ref> > src/types/database.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type LedgerType = "gave" | "got";
/** "credit": bought on credit; the debt is the linked `ledger_entry_id`. */
export type PaymentMethod = "cash" | "card" | "mobile_wallet" | "bank" | "other" | "credit";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          currency: string;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          currency?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      contacts: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          phone: string | null;
          note: string | null;
          archived: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          phone?: string | null;
          note?: string | null;
          archived?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["contacts"]["Insert"]>;
        Relationships: [];
      };
      ledger_entries: {
        Row: {
          id: string;
          user_id: string;
          contact_id: string;
          type: LedgerType;
          amount: number;
          entry_date: string;
          due_date: string | null;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          contact_id: string;
          type: LedgerType;
          amount: number;
          entry_date?: string;
          due_date?: string | null;
          note?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["ledger_entries"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "ledger_entries_contact_id_fkey";
            columns: ["contact_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id"];
          },
        ];
      };
      expense_categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          color: string | null;
          icon: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          color?: string | null;
          icon?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["expense_categories"]["Insert"]>;
        Relationships: [];
      };
      expenses: {
        Row: {
          id: string;
          user_id: string;
          category_id: string | null;
          amount: number;
          expense_date: string;
          payment_method: PaymentMethod;
          note: string | null;
          ledger_entry_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          category_id?: string | null;
          amount: number;
          expense_date?: string;
          payment_method?: PaymentMethod;
          note?: string | null;
          ledger_entry_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["expenses"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "expenses_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "expense_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "expenses_ledger_entry_id_fkey";
            columns: ["ledger_entry_id"];
            isOneToOne: true;
            referencedRelation: "ledger_entries";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      contact_balances: {
        Row: {
          contact_id: string;
          user_id: string;
          name: string;
          archived: boolean;
          balance: number;
          last_activity: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      add_credit_purchase: {
        Args: {
          p_contact_id: string;
          p_category_id: string;
          p_amount: number;
          p_date?: string;
          p_note?: string | null;
          /** The new ledger entry's id. Sending the same one again updates that entry. */
          p_entry_id?: string;
        };
        /** The new ledger entry's id. */
        Returns: string;
      };
      /** Writes an entry that was added on a device, once. False: it had already been written. */
      sync_entry: {
        Args: {
          p_entry_id: string;
          p_kind: "expense" | "credit" | "gave" | "got";
          p_amount: number;
          p_date: string;
          p_created_at: string;
          p_note?: string | null;
          p_contact_id?: string | null;
          p_category_id?: string | null;
          p_payment_method?: PaymentMethod | null;
        };
        Returns: boolean;
      };
      /** Starts the limits of a session that just began. */
      start_session: { Args: { p_keep: boolean }; Returns: boolean };
      /** Counts as use. False: the session has ended. */
      touch_session: { Args: Record<never, never>; Returns: boolean };
      /** Like touch_session, without counting as use. */
      session_is_live: { Args: Record<never, never>; Returns: boolean };
    };
    Enums: {
      ledger_type: LedgerType;
      payment_method: PaymentMethod;
    };
    CompositeTypes: Record<string, never>;
  };
};
