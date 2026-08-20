import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

client = OpenAI(
    base_url=os.getenv("NVIDIA_BASE_URL"),
    api_key=os.getenv("NVIDIA_API_KEY"),
    timeout=float(os.getenv("NVIDIA_TIMEOUT_SECONDS", 120)),
)

response = client.chat.completions.create(
    model=os.getenv("NVIDIA_MODEL"),
    messages=[
        {
            "role": "user",
            "content": "Explain what RAG is in one paragraph."
        }
    ],
    temperature=float(os.getenv("NVIDIA_TEMPERATURE", 0.0)),
    top_p=float(os.getenv("NVIDIA_TOP_P", 1.0)),
    max_tokens=int(os.getenv("NVIDIA_MAX_TOKENS", 2048)),
)

print(response.choices[0].message.content)