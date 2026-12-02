export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: { id: string; display_name?: string | null; avatar_url?: string | null };
        Update: { display_name?: string | null; avatar_url?: string | null };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          category: string;
          priority: string;
          status: string;
          due_date: string | null;
          is_daily: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          category?: string;
          priority?: string;
          status?: string;
          due_date?: string | null;
          is_daily?: boolean;
        };
        Update: {
          title?: string;
          description?: string | null;
          category?: string;
          priority?: string;
          status?: string;
          due_date?: string | null;
          is_daily?: boolean;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          user_id: string;
          theme: string;
          display_name: string | null;
          email_notif: boolean;
          daily_reminder: boolean;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          theme?: string;
          display_name?: string | null;
          email_notif?: boolean;
          daily_reminder?: boolean;
        };
        Update: {
          theme?: string;
          display_name?: string | null;
          email_notif?: boolean;
          daily_reminder?: boolean;
        };
        Relationships: [];
      };
      streaks: {
        Row: { user_id: string; days: string[]; updated_at: string };
        Insert: { user_id: string; days?: string[] };
        Update: { days?: string[] };
        Relationships: [];
      };
      portfolio: {
        Row: {
          user_id: string;
          name: string | null;
          title: string | null;
          bio: string | null;
          location: string | null;
          website: string | null;
          github: string | null;
          linkedin: string | null;
          skills: Json;
          experience: Json;
          projects: Json;
          achievements: Json;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          name?: string | null;
          title?: string | null;
          bio?: string | null;
          location?: string | null;
          website?: string | null;
          github?: string | null;
          linkedin?: string | null;
          skills?: Json;
          experience?: Json;
          projects?: Json;
          achievements?: Json;
        };
        Update: {
          name?: string | null;
          title?: string | null;
          bio?: string | null;
          location?: string | null;
          website?: string | null;
          github?: string | null;
          linkedin?: string | null;
          skills?: Json;
          experience?: Json;
          projects?: Json;
          achievements?: Json;
        };
        Relationships: [];
      };
      friends: {
        Row: { user_id: string; list: Json; updated_at: string };
        Insert: { user_id: string; list?: Json };
        Update: { list?: Json };
        Relationships: [];
      };
      teams: {
        Row: { user_id: string; list: Json; updated_at: string };
        Insert: { user_id: string; list?: Json };
        Update: { list?: Json };
        Relationships: [];
      };
      daily_repeat: {
        Row: { user_id: string; templates: Json; last_run: string | null; updated_at: string };
        Insert: { user_id: string; templates?: Json; last_run?: string | null };
        Update: { templates?: Json; last_run?: string | null };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          body: string;
          kind: string;
          read: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          body?: string;
          kind?: string;
          read?: boolean;
        };
        Update: { title?: string; body?: string; kind?: string; read?: boolean };
        Relationships: [];
      };
      quiz_history: {
        Row: {
          id: string;
          user_id: string;
          category: string;
          topic: string | null;
          score: number;
          total: number;
          date: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category: string;
          topic?: string | null;
          score: number;
          total?: number;
          date?: string;
        };
        Update: never;
        Relationships: [];
      };
      activity: {
        Row: { id: string; user_id: string; kind: string; detail: Json; ts: string };
        Insert: { id?: string; user_id: string; kind: string; detail?: Json };
        Update: never;
        Relationships: [];
      };
      sign_in_logs: {
        Row: {
          id: string;
          user_id: string;
          email: string;
          signed_in_at: string;
          ip_address: string | null;
          user_agent: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          email: string;
          signed_in_at?: string;
          ip_address?: string | null;
          user_agent?: string | null;
        };
        Update: never;
        Relationships: [];
      };
      skills: {
        Row: { id: string; user_id: string; name: string; level: number; sort_order: number };
        Insert: { id?: string; user_id: string; name: string; level?: number; sort_order?: number };
        Update: { name?: string; level?: number; sort_order?: number };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
  };
};

export const Constants = { public: { Enums: {} } } as const;
