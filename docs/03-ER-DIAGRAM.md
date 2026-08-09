# Database ER Diagram — Baseline

Matches `supabase/schema.sql` exactly. If these ever drift, the SQL file
wins and this diagram must be updated in the same commit.

```mermaid
erDiagram
    PROFILES ||--o{ MISTAKES : has
    PROFILES ||--o{ FAVORITES : has
    PROFILES ||--o{ ANSWERS : submits
    PROFILES ||--o{ DAILY_PROGRESS : tracks
    PROFILES ||--o{ USER_ACHIEVEMENTS : earns
    PROFILES ||--o{ QUESTIONS : "created_by (admin)"
    PROFILES ||--o{ ANNOUNCEMENTS : "created_by (admin)"

    SECTIONS ||--o{ QUESTIONS : contains
    QUESTIONS ||--o{ CHOICES : has
    QUESTIONS ||--o{ ANSWERS : "answered via"
    QUESTIONS ||--o{ MISTAKES : "tracked in"
    QUESTIONS ||--o{ FAVORITES : "bookmarked in"

    CHOICES ||--o{ ANSWERS : "selected as"

    ACHIEVEMENTS ||--o{ USER_ACHIEVEMENTS : "awarded as"

    PROFILES {
        uuid id PK
        text username
        text avatar_url
        enum role
        enum status
        int daily_goal
        int study_streak
        int longest_streak
        date last_active_date
    }

    SECTIONS {
        uuid id PK
        text slug
        text title
        text description
        int order_index
        bool is_published
    }

    QUESTIONS {
        uuid id PK
        uuid section_id FK
        text body
        text image_url
        text explanation
        enum difficulty
        text_array tags
        bool is_published
        uuid created_by FK
    }

    CHOICES {
        uuid id PK
        uuid question_id FK
        text body
        bool is_correct
    }

    ANSWERS {
        uuid id PK
        uuid user_id FK
        uuid question_id FK
        uuid choice_id FK
        bool is_correct
        int time_taken_seconds
        timestamptz answered_at
    }

    MISTAKES {
        uuid id PK
        uuid user_id FK
        uuid question_id FK
        int wrong_count
        timestamptz last_wrong_at
        bool is_mastered
    }

    FAVORITES {
        uuid id PK
        uuid user_id FK
        uuid question_id FK
    }

    DAILY_PROGRESS {
        uuid id PK
        uuid user_id FK
        date progress_date
        int questions_answered
        int goal_snapshot
    }

    ACHIEVEMENTS {
        uuid id PK
        text code
        text title
        int threshold
    }

    USER_ACHIEVEMENTS {
        uuid id PK
        uuid user_id FK
        uuid achievement_id FK
        timestamptz earned_at
    }

    ANNOUNCEMENTS {
        uuid id PK
        text title
        text body
        bool is_active
        uuid created_by FK
    }
```

## Key invariants encoded in the schema (not just convention)

- `mistakes` has a `unique (user_id, question_id)` constraint — the app
  cannot accidentally duplicate a mistake row even if it tried.
- `choices` has a partial unique index guaranteeing at most one
  `is_correct = true` row per question.
- `profiles` has a partial unique index on `(role = 'super_admin')`
  guaranteeing at most one super admin ever exists, backed by a trigger
  that also checks the account's email against `SUPER_ADMIN_EMAIL`.
