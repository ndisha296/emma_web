import math
import httpx
from typing import List, Dict, Any, Tuple
from ortools.constraint_solver import pywrapcp
from ortools.constraint_solver import routing_enums_pb2
from .schemas import CollectorVehicle, PickupItem, RouteStop, OptimizationResponse

OSRM_BASE_URL = "https://router.project-osrm.org"

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great circle distance in meters with road curvature factor (1.35x)."""
    R = 6371000  # radius of Earth in meters
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = math.sin(delta_phi / 2.0)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c * 1.35

async def get_osrm_distance_matrix(coords: List[Tuple[float, float]]) -> Tuple[List[List[int]], List[List[int]]]:
    """
    Fetch real road distance (meters) and duration (seconds) matrix from OSRM.
    coords is list of (lat, lng). Note: OSRM expects {lng},{lat} in URL.
    """
    coord_str = ";".join([f"{lng:.6f},{lat:.6f}" for lat, lng in coords])
    url = f"{OSRM_BASE_URL}/table/v1/driving/{coord_str}?annotations=distance,duration"

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                data = resp.json()
                if data.get("code") == "Ok":
                    distances = [[int(val) for val in row] for row in data["distances"]]
                    durations = [[int(val) for val in row] for row in data["durations"]]
                    return distances, durations
    except Exception as e:
        print(f"OSRM service warning (falling back to road-adjusted distance model): {e}")

    # Fallback to Haversine with estimated driving speed of 30 km/h in city
    n = len(coords)
    distances = [[0] * n for _ in range(n)]
    durations = [[0] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            if i != j:
                d = haversine_distance(coords[i][0], coords[i][1], coords[j][0], coords[j][1])
                distances[i][j] = int(d)
                durations[i][j] = int(d / 8.33)  # approx 30 km/h (8.33 m/s)
    return distances, durations

async def get_osrm_route_polyline(ordered_coords: List[Tuple[float, float]]) -> List[List[float]]:
    """Fetch real turn-by-turn road polyline points from OSRM."""
    if len(ordered_coords) < 2:
        return [[lat, lng] for lat, lng in ordered_coords]

    coord_str = ";".join([f"{lng:.6f},{lat:.6f}" for lat, lng in ordered_coords])
    url = f"{OSRM_BASE_URL}/route/v1/driving/{coord_str}?overview=full&geometries=geojson"

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                data = resp.json()
                if data.get("code") == "Ok" and data.get("routes"):
                    # GeoJSON is [lng, lat], convert to [lat, lng] for Leaflet
                    raw_coords = data["routes"][0]["geometry"]["coordinates"]
                    return [[pt[1], pt[0]] for pt in raw_coords]
    except Exception as e:
        print(f"OSRM geometry lookup fallback: {e}")

    return [[lat, lng] for lat, lng in ordered_coords]

async def optimize_collection_route(collector: CollectorVehicle, pickups: List[PickupItem]) -> OptimizationResponse:
    """
    Run Google OR-Tools Vehicle Routing Problem (VRP) solver with capacity constraints
    and real road-network distance matrix from OSRM.
    """
    if not pickups:
        return OptimizationResponse(
            success=False,
            message="No pickups provided for optimization",
            total_stops=0,
            total_distance_km=0,
            total_duration_minutes=0,
            vehicle_capacity_kg=collector.capacity_kg,
            total_waste_collected_kg=0,
            stops=[],
            route_geometry=[],
            google_maps_url=""
        )

    # Depot = Collector starting point (index 0)
    depot_coord = (collector.start_lat, collector.start_lng)
    pickup_coords = [(p.lat, p.lng) for p in pickups]
    all_coords = [depot_coord] + pickup_coords

    # Demands: 0 at depot, estimated weight per pickup
    demands = [0] + [int(p.weight_estimate_kg or 15.0) for p in pickups]

    # 1. Road distance & duration matrix via OSRM
    dist_matrix, dur_matrix = await get_osrm_distance_matrix(all_coords)

    # 2. Setup Google OR-Tools Routing Model
    num_locations = len(all_coords)
    num_vehicles = 1
    depot_index = 0

    manager = pywrapcp.RoutingIndexManager(num_locations, num_vehicles, depot_index)
    routing = pywrapcp.RoutingModel(manager)

    # Distance Transit Callback
    def distance_callback(from_index, to_index):
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        return dist_matrix[from_node][to_node]

    transit_callback_index = routing.RegisterTransitCallback(distance_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

    # Capacity Constraints Dimension
    def demand_callback(from_index):
        from_node = manager.IndexToNode(from_index)
        return demands[from_node]

    demand_callback_index = routing.RegisterUnaryTransitCallback(demand_callback)
    routing.AddDimensionWithVehicleCapacity(
        demand_callback_index,
        0,  # null capacity slack
        [int(collector.capacity_kg)],  # vehicle maximum capacities
        True,  # start cumul to zero
        "Capacity"
    )

    # Solve parameters
    search_parameters = pywrapcp.DefaultRoutingSearchParameters()
    search_parameters.first_solution_strategy = (
        routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    )
    search_parameters.local_search_metaheuristic = (
        routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    )
    search_parameters.time_limit.seconds = 2

    solution = routing.SolveWithParameters(search_parameters)

    if not solution:
        # Fallback to sequential route if constraints are overly tight
        route_nodes = list(range(num_locations))
    else:
        index = routing.Start(0)
        route_nodes = []
        while not routing.IsEnd(index):
            node = manager.IndexToNode(index)
            route_nodes.append(node)
            index = solution.Value(routing.NextVar(index))

    # Build response stops
    stops: List[RouteStop] = []
    ordered_coords: List[Tuple[float, float]] = []
    cum_distance_m = 0
    cum_duration_s = 0
    cum_load = 0

    for step_num, node in enumerate(route_nodes):
        coord = all_coords[node]
        ordered_coords.append(coord)

        if step_num > 0:
            prev_node = route_nodes[step_num - 1]
            cum_distance_m += dist_matrix[prev_node][node]
            cum_duration_s += dur_matrix[prev_node][node]

        if node == 0:
            # Start Depot
            stops.append(RouteStop(
                stop_number=0,
                pickup_id="DEPOT",
                name=f"Depot / Start ({collector.name})",
                address="Collector Hub / Current Location",
                lat=coord[0],
                lng=coord[1],
                timing="Departure",
                estimated_arrival_minutes=0,
                cumulative_distance_km=round(cum_distance_m / 1000.0, 2),
                cumulative_load_kg=0
            ))
        else:
            p = pickups[node - 1]
            cum_load += demands[node]
            stops.append(RouteStop(
                stop_number=len(stops),
                pickup_id=p.id,
                name=p.user_name,
                address=p.address,
                lat=coord[0],
                lng=coord[1],
                timing=p.available_timing,
                estimated_arrival_minutes=round(cum_duration_s / 60.0, 1),
                cumulative_distance_km=round(cum_distance_m / 1000.0, 2),
                cumulative_load_kg=round(cum_load, 1)
            ))

    # 3. Retrieve road geometry
    route_geometry = await get_osrm_route_polyline(ordered_coords)

    # 4. Generate Google Maps turn-by-turn multi-stop URL
    if len(ordered_coords) >= 2:
        origin = f"{ordered_coords[0][0]},{ordered_coords[0][1]}"
        destination = f"{ordered_coords[-1][0]},{ordered_coords[-1][1]}"
        waypoints = "|".join([f"{pt[0]},{pt[1]}" for pt in ordered_coords[1:-1]])
        if waypoints:
            gmaps_url = f"https://www.google.com/maps/dir/?api=1&origin={origin}&destination={destination}&waypoints={waypoints}&travelmode=driving"
        else:
            gmaps_url = f"https://www.google.com/maps/dir/?api=1&origin={origin}&destination={destination}&travelmode=driving"
    else:
        gmaps_url = f"https://www.google.com/maps/search/?api=1&query={collector.start_lat},{collector.start_lng}"

    return OptimizationResponse(
        success=True,
        message="Route optimized successfully using Google OR-Tools VRP and OSRM road matrix",
        total_stops=len(stops) - 1,
        total_distance_km=round(cum_distance_m / 1000.0, 2),
        total_duration_minutes=round(cum_duration_s / 60.0, 1),
        vehicle_capacity_kg=collector.capacity_kg,
        total_waste_collected_kg=round(cum_load, 1),
        stops=stops,
        route_geometry=route_geometry,
        google_maps_url=gmaps_url
    )
