export type AdminUser = { id: string; email: string; name: string; role: string; suspended: boolean; credits: number; plan: string };
export type Provider = { id: string; name: string; kind: "openai" | "gemini"; base_url: string; api_key_env: string;
  key_configured: boolean; enabled: boolean; requests_24h: number; errors_24h: number };
export type Model = { id?: string; provider_id: string; model_id: string; label: string; category: string;
  input_rate: number; output_rate: number; input_cost_usd: number; output_cost_usd: number;
  max_output_tokens: number; enabled: boolean; priority: number };
