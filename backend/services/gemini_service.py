import os
from google import genai


def generate_lifestyle_recommendations(user_data):
    """
    Generate lifestyle recommendations using Gemini Flash.
    """

    # Get API key
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY environment variable not set")

    # Create Gemini client (NEW SDK)
    client = genai.Client(api_key=api_key)

    # Format user data
    user_details = "\n".join([f"{key}: {value}" for key, value in user_data.items()])

    # Prompt
    prompt = f"""
You are a medical lifestyle advisor.

A patient has high risk of oral cancer.

Patient details:
{user_details}

Provide:
1. Lifestyle changes
2. Diet recommendations
3. Habits to avoid
4. Oral care practices
5. Preventive medical advice
6. When to consult a doctor

Keep the response structured and easy to understand.
Do NOT give diagnosis or prescription drugs.
Focus on prevention and lifestyle improvement.
"""

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt
        )

        # Extract text safely
        if response and response.text:
            return response.text
        else:
            return "No recommendations generated."

    except Exception as e:
        print("Gemini error:", str(e))
        return f"Gemini API error: {str(e)}"
