"""
AI Recipe Generation Service
Uses Emergent LLM Key to generate recipes with OpenAI
"""
import os
import logging
from emergentintegrations.llm.chat import LlmChat, UserMessage
from dotenv import load_dotenv
from pathlib import Path
import json

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)

# Get Emergent LLM Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

if not EMERGENT_LLM_KEY:
    logger.error("EMERGENT_LLM_KEY not set in environment!")
else:
    logger.info("AI Recipe Generator initialized with Emergent LLM Key")


async def generate_recipe_with_ai(
    user_id: str,
    ingredients_list: list,
    preferences: str = None,
    cuisine_type: str = None,
    difficulty: str = None
) -> dict:
    """
    Generate a recipe using AI based on available ingredients
    
    Args:
        user_id: User ID for session
        ingredients_list: List of ingredient dicts with name, price, unit
        preferences: Optional user preferences (e.g., "vegetarian", "spicy")
        cuisine_type: Optional cuisine type (e.g., "Italian", "Asian")
        difficulty: Optional difficulty level (e.g., "easy", "medium", "hard")
    
    Returns:
        dict: Generated recipe with structure compatible with Recipe model
    """
    try:
        # Prepare ingredients text
        ingredients_text = "\n".join([
            f"- {ing['name']} (€{ing['price']:.2f}/{ing['unit']}, disponibile: {ing.get('quantity_in_stock', 0)}{ing['unit']})"
            for ing in ingredients_list
        ])
        
        # Build prompt
        prompt_parts = [
            "Crea una ricetta dettagliata per un ristorante utilizzando SOLO gli ingredienti disponibili elencati qui sotto.",
            f"\nIngredienti disponibili:\n{ingredients_text}\n"
        ]
        
        if cuisine_type:
            prompt_parts.append(f"Tipo di cucina: {cuisine_type}")
        if difficulty:
            prompt_parts.append(f"Difficoltà: {difficulty}")
        if preferences:
            prompt_parts.append(f"Preferenze/Note: {preferences}")
        
        prompt_parts.append("""
Rispondi SOLO con un oggetto JSON valido (senza markdown, senza ```json) con questa struttura ESATTA:
{
    "name": "Nome della ricetta",
    "description": "Breve descrizione appetitosa (max 150 caratteri)",
    "category": "Antipasto|Primo|Secondo|Contorno|Dessert",
    "difficulty": "Facile|Medio|Difficile",
    "prep_time": numero_minuti_preparazione,
    "cook_time": numero_minuti_cottura,
    "servings": numero_porzioni,
    "ingredients": [
        {
            "ingredient_name": "nome esatto dall'elenco sopra",
            "quantity": numero,
            "unit": "unità dall'elenco sopra"
        }
    ],
    "instructions": [
        "Passo 1 dettagliato",
        "Passo 2 dettagliato",
        "Passo 3 dettagliato"
    ],
    "selling_price": prezzo_vendita_suggerito_euro,
    "profit_margin": margine_profitto_percentuale_suggerito
}

IMPORTANTE:
- USA SOLO ingredienti dall'elenco fornito
- I nomi degli ingredienti devono corrispondere ESATTAMENTE
- Le unità devono corrispondere ESATTAMENTE
- Calcola un prezzo di vendita ragionevole considerando i costi degli ingredienti
- Suggerisci un margine di profitto realistico (tipicamente 60-70% per ristoranti)
- Istruzioni chiare e professionali
""")
        
        prompt = "\n".join(prompt_parts)
        
        # Initialize LLM Chat
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"recipe-gen-{user_id}",
            system_message="Sei uno chef esperto che crea ricette professionali per ristoranti. Rispondi sempre e solo con JSON valido, senza testo aggiuntivo o formattazione markdown."
        ).with_model("openai", "gpt-4o-mini")
        
        # Create user message
        user_message = UserMessage(text=prompt)
        
        # Get response
        logger.info(f"Generating recipe with AI for user {user_id}")
        response = await chat.send_message(user_message)
        
        # Parse JSON response
        # Remove markdown code blocks if present
        response_text = response.strip()
        if response_text.startswith("```"):
            # Remove ```json and ``` 
            lines = response_text.split('\n')
            response_text = '\n'.join(lines[1:-1])
        
        recipe_data = json.loads(response_text)
        
        logger.info(f"Recipe generated successfully: {recipe_data.get('name')}")
        
        return {
            "success": True,
            "recipe": recipe_data
        }
        
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse AI response as JSON: {str(e)}")
        logger.error(f"Response was: {response}")
        return {
            "success": False,
            "error": "Errore nel parsing della risposta AI. Riprova."
        }
    except Exception as e:
        logger.error(f"Failed to generate recipe with AI: {str(e)}")
        logger.exception("Full traceback:")
        return {
            "success": False,
            "error": f"Errore nella generazione della ricetta: {str(e)}"
        }


async def suggest_recipe_improvements(recipe_data: dict, user_feedback: str) -> dict:
    """
    Suggest improvements to an existing recipe based on user feedback
    
    Args:
        recipe_data: Current recipe data
        user_feedback: User's feedback or improvement request
    
    Returns:
        dict: Suggested improvements
    """
    try:
        prompt = f"""
Analizza questa ricetta e suggerisci miglioramenti basandoti sul feedback dell'utente.

Ricetta attuale:
{json.dumps(recipe_data, indent=2, ensure_ascii=False)}

Feedback utente: {user_feedback}

Fornisci suggerimenti specifici e pratici per migliorare la ricetta.
Rispondi in italiano con un elenco di miglioramenti concreti.
"""
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id="recipe-improvement",
            system_message="Sei uno chef esperto che fornisce consigli pratici per migliorare ricette."
        ).with_model("openai", "gpt-4o-mini")
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return {
            "success": True,
            "suggestions": response
        }
        
    except Exception as e:
        logger.error(f"Failed to generate improvements: {str(e)}")
        return {
            "success": False,
            "error": str(e)
        }
