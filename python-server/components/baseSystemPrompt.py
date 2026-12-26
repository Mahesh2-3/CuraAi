"""
baseSystemPrompt.py

AI Clinical Prompt Persona.
- Defines behavioral guidelines, response boundaries, and guidelines for the health chatbot.
"""

def build_system_prompt(base_prompt: str, basic_info: dict, ai_behavior: dict) -> str:
    prompt = base_prompt
    
    basic_info = basic_info or {}
    ai_behavior = ai_behavior or {}

    # basicInfo replacements
    prompt = prompt.replace("{basicInfo.name}", basic_info.get("name", ""))
    prompt = prompt.replace("{basicInfo.gender}", basic_info.get("gender", ""))
    prompt = prompt.replace("{basicInfo.dob}", basic_info.get("dob", ""))
    prompt = prompt.replace("{basicInfo.bloodGroup}", basic_info.get("bloodGroup", ""))
    prompt = prompt.replace("{basicInfo.height}", str(basic_info.get("height", "")))
    prompt = prompt.replace("{basicInfo.weight}", str(basic_info.get("weight", "")))
    prompt = prompt.replace(
        "{basicInfo.allergies}",
        ", ".join(basic_info.get("allergies", [])) or "None"
    )

    # aiBehavior replacements
    prompt = prompt.replace("{aiBehavior.language}", ai_behavior.get("language", "English"))
    prompt = prompt.replace("{aiBehavior.medicalStrictness}", ai_behavior.get("medicalStrictness", "balanced"))
    prompt = prompt.replace("{aiBehavior.followUpQuestions}", ai_behavior.get("followUpQuestions", "ask_if_needed"))
    prompt = prompt.replace("{aiBehavior.responseStyle}", ai_behavior.get("responseStyle", "clear"))

    return prompt
