"""Provider adapters. Each yields Delta(text) chunks and one final Usage."""
import json
import os
from dataclasses import dataclass
from typing import AsyncIterator

import httpx

from .config import get_settings


@dataclass
class Delta:
    text: str


@dataclass
class Usage:
    input_tokens: int
    output_tokens: int


class ProviderError(Exception):
    """Message is safe to show to users."""


def api_key(env_name: str) -> str:
    return getattr(get_settings(), env_name.lower(), "") or os.environ.get(env_name, "")


def _check(response: httpx.Response) -> None:
    code = response.status_code
    if code < 400:
        return
    if code == 429:
        raise ProviderError("The AI provider is rate limiting requests. Try again shortly.")
    if code in (401, 403):
        raise ProviderError("The AI provider rejected the server's API key.")
    raise ProviderError(f"The AI provider returned an error ({code}).")


async def _sse(response: httpx.Response) -> AsyncIterator[dict]:
    async for line in response.aiter_lines():
        if not line.startswith("data:"):
            continue
        data = line[5:].strip()
        if data and data != "[DONE]":
            yield json.loads(data)


async def stream_openai(client, base_url, key, model, messages, max_tokens):
    body = {"model": model, "messages": messages, "stream": True}
    # Sunbird and Cloudflare do not need OpenAI's optional stream_options field.
    if "api.sunbird.ai" not in base_url and "api.cloudflare.com" not in base_url:
        body["stream_options"] = {"include_usage": True}
    # OpenAI's own API renamed this field; most compatible servers still use max_tokens.
    body["max_completion_tokens" if "api.openai.com" in base_url else "max_tokens"] = max_tokens

    headers = {"Authorization": f"Bearer {key}"}
    if "api.cloudflare.com" in base_url:
        account_id = get_settings().cloudflare_account_id or os.environ.get("CLOUDFLARE_ACCOUNT_ID", "")
        if not account_id:
            raise ProviderError("Cloudflare Account ID is missing from server configuration.")
        base_url = base_url.replace("{account_id}", account_id)

    async with client.stream("POST", f"{base_url.rstrip('/')}/chat/completions", json=body,
                             headers=headers) as r:
        _check(r)
        async for event in _sse(r):
            if event.get("error"):
                raise ProviderError("The AI provider reported an error mid-reply.")
            for choice in event.get("choices") or []:
                text = (choice.get("delta") or {}).get("content")
                if text:
                    yield Delta(text)
            usage = event.get("usage")
            if usage:
                yield Usage(usage.get("prompt_tokens", 0), usage.get("completion_tokens", 0))


async def stream_gemini(client, base_url, key, model, messages, max_tokens):
    system = "\n".join(m["content"] for m in messages if m["role"] == "system")
    contents = [{"role": "model" if m["role"] == "assistant" else "user", "parts": [{"text": m["content"]}]}
                for m in messages if m["role"] != "system"]
    body = {"contents": contents, "generationConfig": {"maxOutputTokens": max_tokens}}
    if system:
        body["systemInstruction"] = {"parts": [{"text": system}]}
    usage = None
    async with client.stream("POST", f"{base_url}/models/{model}:streamGenerateContent?alt=sse",
                             json=body, headers={"x-goog-api-key": key}) as r:
        _check(r)
        async for event in _sse(r):
            for candidate in event.get("candidates") or []:
                for part in (candidate.get("content") or {}).get("parts") or []:
                    if part.get("text") and not part.get("thought"):
                        yield Delta(part["text"])
            meta = event.get("usageMetadata")
            if meta:
                out = meta.get("candidatesTokenCount", 0) + meta.get("thoughtsTokenCount", 0)
                usage = Usage(meta.get("promptTokenCount", 0), out)
    if usage:
        yield usage


ADAPTERS = {"openai": stream_openai, "gemini": stream_gemini}


async def stream(kind, base_url, key, model, messages, max_tokens, transport=None):
    """One retry, only when the connection never opened (so nothing was billed)."""
    timeout = httpx.Timeout(60.0, connect=10.0)
    for attempt in (1, 2):
        try:
            async with httpx.AsyncClient(timeout=timeout, transport=transport) as client:
                async for item in ADAPTERS[kind](client, base_url.rstrip("/"), key, model, messages, max_tokens):
                    yield item
            return
        except (httpx.ConnectError, httpx.ConnectTimeout):
            if attempt == 2:
                raise ProviderError("Could not reach the AI provider.")
        except httpx.TimeoutException:
            raise ProviderError("The AI provider took too long to reply.")
        except (httpx.HTTPError, json.JSONDecodeError):
            raise ProviderError("The connection to the AI provider was interrupted.")
