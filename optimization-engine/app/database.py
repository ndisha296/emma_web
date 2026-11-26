import os
from dotenv import load_dotenv
from supabase import create_client, Client
from typing import List, Dict, Any, Optional

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")

supabase_client: Optional[Client] = None

if SUPABASE_URL and SUPABASE_KEY and not SUPABASE_URL.startswith("https://your-project"):
    try:
        supabase_client = create_client(SUPABASE_URL, SUPABASE_KEY)
    except Exception as e:
        print(f"Supabase connection notice: {e}")

async def get_pending_pickups() -> List[Dict[str, Any]]:
    """Retrieve real pending doorstep pickups from Supabase database."""
    if supabase_client:
        try:
            res = supabase_client.table("pickups").select("*").eq("status", "pending").execute()
            return res.data or []
        except Exception as e:
            print(f"Error querying Supabase pickups: {e}")
    return []

async def get_collector_profile(collector_id: str) -> Optional[Dict[str, Any]]:
    """Retrieve collector vehicle / drop facility details."""
    if supabase_client:
        try:
            res = supabase_client.table("profiles").select("*").eq("id", collector_id).single().execute()
            return res.data
        except Exception as e:
            print(f"Error querying Supabase collector profile: {e}")
    return None
