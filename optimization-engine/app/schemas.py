from pydantic import BaseModel
from typing import List, Optional

class Location(BaseModel):
    lat: float
    lng: float
    address: Optional[str] = None

class PickupItem(BaseModel):
    id: str
    user_name: str
    user_phone: Optional[str] = None
    address: str
    lat: float
    lng: float
    categories: List[str]
    available_timing: str
    weight_estimate_kg: Optional[float] = 15.0

class CollectorVehicle(BaseModel):
    id: str
    name: str
    capacity_kg: float = 500.0
    start_lat: float
    start_lng: float
    end_lat: Optional[float] = None
    end_lng: Optional[float] = None

class OptimizationRequest(BaseModel):
    collector: CollectorVehicle
    pickups: List[PickupItem]

class RouteStop(BaseModel):
    stop_number: int
    pickup_id: Optional[str] = None
    name: str
    address: str
    lat: float
    lng: float
    timing: Optional[str] = None
    estimated_arrival_minutes: float
    cumulative_distance_km: float
    cumulative_load_kg: float

class OptimizationResponse(BaseModel):
    success: bool
    message: str
    total_stops: int
    total_distance_km: float
    total_duration_minutes: float
    vehicle_capacity_kg: float
    total_waste_collected_kg: float
    stops: List[RouteStop]
    route_geometry: Optional[List[List[float]]] = []
    google_maps_url: str
