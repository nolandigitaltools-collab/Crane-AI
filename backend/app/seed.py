"""Default plans, providers and models. Only inserts what is missing, so admin edits survive.
Credit rates are starting placeholders: set them from each provider's price list before launch."""
from sqlalchemy import select
from sqlalchemy.orm import Session as DB

from .models import AIModel, AIProvider, Plan

PLANS = [("free", "Free", 0, 100), ("student", "Student", 5000, 1000),
         ("plus", "Plus", 15000, 3500), ("pro", "Pro", 35000, 9000),
         ("business", "Business", None, 0)]

PROVIDERS = [("groq", "Groq", "openai", "https://api.groq.com/openai/v1", "GROQ_API_KEY"),
             ("sunbird", "Sunbird AI", "openai", "https://api.sunbird.ai/tasks", "SUNBIRD_API_KEY"),
             ("gemini", "Google Gemini", "gemini", "https://generativelanguage.googleapis.com/v1beta",
              "GEMINI_API_KEY"),
             ("openai", "OpenAI", "openai", "https://api.openai.com/v1", "OPENAI_API_KEY"),
             ("cloudflare", "Cloudflare Workers AI", "openai",
              "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1", "CLOUDFLARE_API_TOKEN")]

# provider, model id, label, category, input rate, output rate, priority
MODELS = [("groq", "openai/gpt-oss-20b", "GPT-OSS 20B (Groq)", "fast", 1, 2, 10),
          ("sunbird", "sunflower-9b", "Sunflower 9B (African Languages)", "african", 1, 2, 5),
          ("sunbird", "sunflower-14b", "Sunflower 14B (Ugandan Languages)", "african_14b", 2, 4, 6),
          ("gemini", "gemini-3.1-flash-lite", "Gemini 3.1 Flash-Lite", "fast", 1, 3, 20),
          ("groq", "openai/gpt-oss-120b", "GPT-OSS 120B (Groq)", "reasoning", 2, 4, 10),
          ("gemini", "gemini-3.5-flash", "Gemini 3.5 Flash", "coding", 4, 18, 20),
          ("gemini", "gemini-3.5-flash", "Gemini 3.5 Flash (research)", "research", 4, 18, 20),
          ("cloudflare", "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
           "Llama 3.3 70B (Cloudflare)", "reasoning", 2, 5, 15),
          ("cloudflare", "@cf/qwen/qwen2.5-coder-32b-instruct",
           "Qwen 2.5 Coder 32B (Cloudflare)", "coding", 2, 5, 15)]


def seed(db: DB) -> None:
    for pid, name, price, credits in PLANS:
        if not db.get(Plan, pid):
            db.add(Plan(id=pid, name=name, price_ugx=price, monthly_credits=credits))
    for pid, name, kind, url, env in PROVIDERS:
        if not db.get(AIProvider, pid):
            db.add(AIProvider(id=pid, name=name, kind=kind, base_url=url, api_key_env=env))
    db.flush()
    # Seed only missing provider/model pairs. This is safe on existing production databases.
    for provider, model, label, category, i, o, priority in MODELS:
        existing = db.scalar(select(AIModel).where(
            AIModel.provider_id == provider, AIModel.model_id == model
        ))
        if existing:
            existing.label, existing.category = label, category
            existing.input_rate, existing.output_rate = i, o
            existing.priority = priority
        else:
            db.add(AIModel(provider_id=provider, model_id=model, label=label, category=category,
                           input_rate=i, output_rate=o, priority=priority))
    db.commit()
