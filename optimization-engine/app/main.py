from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .schemas import OptimizationRequest, OptimizationResponse
from .optimizer import optimize_collection_route

app = FastAPI(
    title="EMMA Smart Route Optimization Engine",
    description="VRP Solver powered by Google OR-Tools and OSRM Road Distance Matrix for Waste Collectors",
    version="1.0.0"
)

# Enable CORS for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "EMMA OR-Tools Optimization Engine",
        "ortools": "active",
        "osrm_routing": "connected"
    }

@app.post("/api/optimize-route", response_model=OptimizationResponse)
async def optimize_route(req: OptimizationRequest):
    """
    Calculate the optimal sequence of waste pickups for a collector vehicle,
    minimizing total road distance and adhering to capacity constraints.
    """
    try:
        result = await optimize_collection_route(req.collector, req.pickups)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
