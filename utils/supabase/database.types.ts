export type Database = {
  public: {
    Tables: {
      daycares: {
        Row: {
          id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          created_at?: string;
        };
      };
      rooms: {
        Row: {
          id: string;
          daycare_id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          daycare_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          daycare_id?: string;
          name?: string;
          created_at?: string;
        };
      };
      children: {
        Row: {
          id: string;
          room_id: string | null;
          full_name: string;
          birth_date: string;
          enrolled_at: string;
          medical_notes: string | null;
          allergy_tags: string[] | null;
          photo_consent: boolean;
          status: "active" | "archived";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          room_id?: string | null;
          full_name: string;
          birth_date: string;
          enrolled_at: string;
          medical_notes?: string | null;
          allergy_tags?: string[] | null;
          photo_consent?: boolean;
          status?: "active" | "archived";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          room_id?: string | null;
          full_name?: string;
          birth_date?: string;
          enrolled_at?: string;
          medical_notes?: string | null;
          allergy_tags?: string[] | null;
          photo_consent?: boolean;
          status?: "active" | "archived";
          created_at?: string;
          updated_at?: string;
        };
      };
      users: {
        Row: {
          id: string;
          daycare_id: string | null;
          role: "staff" | "parent" | "admin";
          status: "pending" | "active";
          full_name: string;
          avatar_url: string | null;
          notify_on_post: boolean;
          daily_summary_enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          daycare_id?: string | null;
          role: "staff" | "parent" | "admin";
          status?: "pending" | "active";
          full_name: string;
          avatar_url?: string | null;
          notify_on_post?: boolean;
          daily_summary_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          daycare_id?: string | null;
          role?: "staff" | "parent" | "admin";
          status?: "pending" | "active";
          full_name?: string;
          avatar_url?: string | null;
          notify_on_post?: boolean;
          daily_summary_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      posts: {
        Row: {
          id: string;
          daycare_id: string;
          author_id: string;
          kind: Database["public"]["Enums"]["post_kind"];
          body: string;
          image_urls: string[];
          audience_kids: string[];
          audience_all_room: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          daycare_id: string;
          author_id: string;
          kind: Database["public"]["Enums"]["post_kind"];
          body: string;
          image_urls?: string[];
          audience_kids?: string[];
          audience_all_room?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          daycare_id?: string;
          author_id?: string;
          kind?: Database["public"]["Enums"]["post_kind"];
          body?: string;
          image_urls?: string[];
          audience_kids?: string[];
          audience_all_room?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      child_status: "active" | "archived";
      post_kind:
        | "meal"
        | "nap"
        | "activity"
        | "achievement"
        | "mood"
        | "photo"
        | "announcement";
      user_role: "staff" | "parent" | "admin";
      user_status: "pending" | "active";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
