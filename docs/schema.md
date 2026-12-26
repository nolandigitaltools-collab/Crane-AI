# Database schema

Generated from `backend/app/models.py`. IDs are UUID strings; times are UTC.

## ai_providers

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(30) | primary key |
| name | VARCHAR(60) |  |
| kind | VARCHAR(10) |  |
| base_url | VARCHAR(300) |  |
| api_key_env | VARCHAR(60) |  |
| enabled | BOOLEAN |  |

## plans

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(20) | primary key |
| name | VARCHAR(40) |  |
| price_ugx | INTEGER | optional |
| monthly_credits | INTEGER |  |

## users

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| email | VARCHAR(320) | unique |
| password_hash | VARCHAR(300) |  |
| role | VARCHAR(10) |  |
| suspended | BOOLEAN |  |
| created_at | DATETIME |  |

## ai_models

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| provider_id | VARCHAR(30) | references ai_providers.id, indexed |
| model_id | VARCHAR(100) |  |
| label | VARCHAR(80) |  |
| category | VARCHAR(20) |  |
| input_rate | INTEGER |  |
| output_rate | INTEGER |  |
| input_cost_usd | FLOAT |  |
| output_cost_usd | FLOAT |  |
| max_output_tokens | INTEGER |  |
| enabled | BOOLEAN |  |
| priority | INTEGER |  |

## audit_logs

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| actor_id | VARCHAR(36) | references users.id, optional |
| action | VARCHAR(60) |  |
| detail | JSON |  |
| created_at | DATETIME | indexed |

## credit_transactions

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| user_id | VARCHAR(36) | references users.id, indexed |
| amount | INTEGER |  |
| kind | VARCHAR(20) |  |
| idempotency_key | VARCHAR(100) |  |
| created_at | DATETIME | indexed |

## credit_wallets

| Column | Type | Notes |
|---|---|---|
| user_id | VARCHAR(36) | primary key, references users.id |
| balance | INTEGER |  |

## payments

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| user_id | VARCHAR(36) | references users.id, indexed |
| plan_id | VARCHAR(20) | references plans.id |
| gateway | VARCHAR(30) |  |
| method | VARCHAR(20) |  |
| amount_ugx | INTEGER |  |
| status | VARCHAR(12) |  |
| created_at | DATETIME | indexed |

## profiles

| Column | Type | Notes |
|---|---|---|
| user_id | VARCHAR(36) | primary key, references users.id |
| name | VARCHAR(100) |  |

## sessions

| Column | Type | Notes |
|---|---|---|
| token_hash | VARCHAR(64) | primary key |
| user_id | VARCHAR(36) | references users.id, indexed |
| expires_at | DATETIME |  |

## subscriptions

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| user_id | VARCHAR(36) | references users.id, unique, indexed |
| plan_id | VARCHAR(20) | references plans.id |
| status | VARCHAR(15) |  |
| next_plan_id | VARCHAR(20) | references plans.id, optional |
| period_end | DATETIME |  |

## workspaces

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| owner_id | VARCHAR(36) | references users.id, indexed |
| name | VARCHAR(100) |  |
| created_at | DATETIME |  |

## conversations

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| user_id | VARCHAR(36) | references users.id, indexed |
| workspace_id | VARCHAR(36) | references workspaces.id, indexed, optional |
| title | VARCHAR(200) |  |
| module | VARCHAR(20) |  |
| created_at | DATETIME |  |
| updated_at | DATETIME | indexed |

## usage_records

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| user_id | VARCHAR(36) | references users.id, indexed |
| model_id | VARCHAR(36) | references ai_models.id, optional |
| model_label | VARCHAR(80) |  |
| input_tokens | INTEGER |  |
| output_tokens | INTEGER |  |
| estimated | BOOLEAN |  |
| credits | INTEGER |  |
| cost_usd | FLOAT |  |
| status | VARCHAR(12) |  |
| created_at | DATETIME | indexed |

## workspace_members

| Column | Type | Notes |
|---|---|---|
| workspace_id | VARCHAR(36) | primary key, references workspaces.id |
| user_id | VARCHAR(36) | primary key, references users.id |
| role | VARCHAR(10) |  |

## messages

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| conversation_id | VARCHAR(36) | references conversations.id, indexed |
| position | INTEGER |  |
| role | VARCHAR(10) |  |
| content | TEXT |  |
| model_label | VARCHAR(80) | optional |
| status | VARCHAR(12) |  |
| created_at | DATETIME |  |

## feedback

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| user_id | VARCHAR(36) | references users.id, indexed |
| message_id | VARCHAR(36) | references messages.id, indexed |
| rating | INTEGER |  |
| created_at | DATETIME |  |

## files

| Column | Type | Notes |
|---|---|---|
| id | VARCHAR(36) | primary key |
| user_id | VARCHAR(36) | references users.id, indexed |
| name | VARCHAR(200) |  |
| size | INTEGER |  |
| text | TEXT |  |
| message_id | VARCHAR(36) | references messages.id, indexed, optional |
| created_at | DATETIME |  |

