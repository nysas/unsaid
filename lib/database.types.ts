// PostgREST schema for Unsaid. Privileges and RLS further restrict writes.
// See supabase/CONTRACT.md for the fields available to signed-in clients.
import type { Domain, Theme, preferences } from "./content";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type UUID = string;
type Timestamp = string;
type Preference = keyof typeof preferences;
type ItemStatus = "open" | "hidden" | "removed";
type AssessmentStatus = "pending" | "qualified" | "not_qualified";
type NotificationKind =
  | "new_perspective"
  | "feedback_received"
  | "content_removed"
  | "assessment_reviewed";

type Profile = {
  id: UUID;
  username: string;
  avatar_seed: string;
  bio: string;
  wants_to_ask: boolean;
  wants_to_help: boolean;
  onboarded: boolean;
  theme: Theme;
  notify_perspectives: boolean;
  notify_feedback: boolean;
  is_admin: boolean;
  created_at: Timestamp;
};

type Post = {
  id: UUID;
  body: string;
  status: ItemStatus;
  report_count: number;
  created_at: Timestamp;
};

type Question = Post & {
  author_id: UUID;
  domain: Domain;
  hoped_for: string | null;
  preference: Preference;
  is_anonymous: boolean;
};

type Perspective = Post & {
  question_id: UUID;
  replier_id: UUID;
  is_public: boolean;
  helpful_count: number;
};

type AssessmentQuestion = {
  id: UUID;
  domain: Domain;
  position: number;
  prompt: string;
};

type AssessmentAttempt = {
  id: UUID;
  user_id: UUID;
  domain: Domain;
  status: AssessmentStatus;
  reviewer_note: string | null;
  created_at: Timestamp;
  reviewed_at: Timestamp | null;
};

type AssessmentAnswer = {
  attempt_id: UUID;
  question_id: UUID;
  answer: string;
};

type Feedback = {
  id: UUID;
  perspective_id: UUID;
  rater_id: UUID;
  helpful: boolean;
  rating: number | null;
  tags: string[];
  thank_you: string | null;
  created_at: Timestamp;
};

type Report = {
  id: UUID;
  reporter_id: UUID;
  question_id: UUID | null;
  perspective_id: UUID | null;
  reason: string;
  created_at: Timestamp;
  resolved_at: Timestamp | null;
};

type Notification = {
  id: UUID;
  user_id: UUID;
  kind: NotificationKind;
  question_id: UUID | null;
  perspective_id: UUID | null;
  attempt_id: UUID | null;
  created_at: Timestamp;
  read_at: Timestamp | null;
};

type Reputation = {
  avg_rating: number | null;
  helpfulness_pct: number | null;
  rating_count: number;
  helpful_count: number;
};

type BrowseQuestion = Omit<Question, "author_id" | "status" | "report_count"> & {
  /** Set only when the asker chose to post this question without anonymity. */
  author_username: string | null;
  answer_count: number;
  is_mine: boolean;
  has_replied: boolean;
  can_reply: boolean;
};

type QuestionPerspective = Pick<Perspective, "id" | "question_id" | "body" | "created_at" | "helpful_count"> & {
  domain: Domain;
  username: string;
  avatar_seed: string;
  is_qualified: boolean;
  qualified_domains: Domain[];
  replier_avg_rating: number | null;
  replier_helpfulness_pct: number | null;
  replier_rating_count: number;
  replier_helpful_count: number;
  is_mine: boolean;
  on_my_question: boolean;
  my_helpful: boolean | null;
};

type ReceivedFeedback = Omit<Feedback, "rater_id"> & { from_asker: boolean };

type PublicPerspective = Pick<Perspective, "id" | "body" | "created_at" | "helpful_count"> & {
  username: string;
  domain: Domain;
};

type PublicProfile = Reputation & {
  username: string;
  avatar_seed: string;
  bio: string;
  perspective_count: number;
  domains: Domain[];
  qualified_domains: Domain[];
};

type ForeignKey<
  TableName extends string,
  Column extends string,
  Target extends string,
  Unique extends boolean = false,
> = {
  foreignKeyName: `${TableName}_${Column}_fkey`;
  columns: [Column];
  isOneToOne: Unique;
  referencedRelation: Target;
  referencedColumns: ["id"];
};

type Table<Row, RequiredKeys extends keyof Row, Relationships = []> = {
  Row: Row;
  Insert: Pick<Row, RequiredKeys> & Partial<Omit<Row, RequiredKeys>>;
  Update: Partial<Row>;
  Relationships: Relationships;
};

type View<Row> = { Row: Row; Relationships: [] };
type NoArgs = Record<PropertyKey, never>;
type ItemType = "question" | "perspective";

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, "id" | "username">;
      questions: Table<Question, "body" | "domain", [
        ForeignKey<"questions", "author_id", "profiles">,
      ]>;
      perspectives: Table<Perspective, "question_id" | "body", [
        ForeignKey<"perspectives", "question_id", "questions">,
        ForeignKey<"perspectives", "replier_id", "profiles">,
      ]>;
      assessment_questions: Table<AssessmentQuestion, "domain" | "position" | "prompt">;
      assessment_attempts: Table<AssessmentAttempt, "domain", [
        ForeignKey<"assessment_attempts", "user_id", "profiles">,
      ]>;
      assessment_answers: Table<AssessmentAnswer, keyof AssessmentAnswer, [
        ForeignKey<"assessment_answers", "attempt_id", "assessment_attempts">,
        ForeignKey<"assessment_answers", "question_id", "assessment_questions">,
      ]>;
      feedback: Table<Feedback, "perspective_id" | "helpful", [
        ForeignKey<"feedback", "perspective_id", "perspectives">,
        ForeignKey<"feedback", "rater_id", "profiles">,
      ]>;
      reports: Table<Report, "reason", [
        ForeignKey<"reports", "reporter_id", "profiles">,
        ForeignKey<"reports", "question_id", "questions">,
        ForeignKey<"reports", "perspective_id", "perspectives">,
      ]>;
      notifications: Table<Notification, "user_id" | "kind", [
        ForeignKey<"notifications", "user_id", "profiles">,
        ForeignKey<"notifications", "question_id", "questions">,
        ForeignKey<"notifications", "perspective_id", "perspectives">,
        ForeignKey<"notifications", "attempt_id", "assessment_attempts">,
      ]>;
    };
    Views: {
      browse_questions: View<BrowseQuestion>;
      question_perspectives: View<QuestionPerspective>;
      received_feedback: View<ReceivedFeedback>;
      my_reputation: View<Reputation & { kind_notes: string[] }>;
      public_profiles: View<PublicProfile>;
      public_perspectives: View<PublicPerspective>;
    };
    Functions: {
      help_feed: {
        Args: NoArgs;
        Returns: BrowseQuestion[];
        SetofOptions: {
          from: "*";
          to: "browse_questions";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      submit_assessment: {
        Args: { p_domain: Domain; p_answers: string[] };
        Returns: UUID;
      };
      delete_account: { Args: NoArgs; Returns: undefined };
      username_available: { Args: { p_username: string }; Returns: boolean };
      delete_question: { Args: { p_question_id: UUID }; Returns: undefined };
      delete_perspective: { Args: { p_perspective_id: UUID }; Returns: undefined };
      admin_stats: {
        Args: NoArgs;
        Returns: {
          user_count: number;
          question_count: number;
          perspective_count: number;
          qualified_repliers: number;
          pending_assessments: number;
          unresolved_reports: number;
          hidden_items: number;
        }[];
      };
      admin_report_queue: {
        Args: NoArgs;
        Returns: {
          item_type: ItemType;
          item_id: UUID;
          body: string;
          status: ItemStatus;
          report_count: number;
          reasons: string[];
          last_report_at: Timestamp | null;
        }[];
      };
      admin_moderate: {
        Args: { p_item_type: ItemType; p_item_id: UUID; p_action: "restore" | "remove" };
        Returns: undefined;
      };
      admin_assessment_queue: {
        Args: { p_status?: AssessmentStatus };
        Returns: {
          attempt_id: UUID;
          username: string;
          domain: Domain;
          status: AssessmentStatus;
          reviewer_note: string | null;
          created_at: Timestamp;
          reviewed_at: Timestamp | null;
          prompts: string[];
          answers: string[];
        }[];
      };
      admin_review_assessment: {
        Args: { p_attempt_id: UUID; p_status: AssessmentStatus; p_note?: string | null };
        Returns: undefined;
      };
    };
    Enums: {
      support_domain: Domain;
      theme: Theme;
      asker_preference: Preference;
      item_status: ItemStatus;
      assessment_status: AssessmentStatus;
      notification_kind: NotificationKind;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];
type Relations = PublicSchema["Tables"] & PublicSchema["Views"];
export type Tables<Name extends keyof Relations> = Relations[Name]["Row"];
export type TablesInsert<Name extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][Name]["Insert"];
export type TablesUpdate<Name extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][Name]["Update"];
export type Enums<Name extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][Name];
