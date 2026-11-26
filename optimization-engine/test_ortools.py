"""
Standalone verification script for Google OR-Tools
Tests the Vehicle Routing Problem (VRP) solver with capacity constraints.
"""
from ortools.constraint_solver import pywrapcp
from ortools.constraint_solver import routing_enums_pb2
import ortools

print(f"Google OR-Tools version: {ortools.__version__}")

def test_vrp():
    # 4 locations (Depot at 0, Pickups at 1, 2, 3)
    distance_matrix = [
        [0, 2450, 4820, 3120],
        [2450, 0, 2810, 1940],
        [4820, 2810, 0, 2180],
        [3120, 1940, 2180, 0]
    ]
    demands = [0, 25, 40, 30]  # kg
    vehicle_capacity = 100     # kg

    manager = pywrapcp.RoutingIndexManager(len(distance_matrix), 1, 0)
    routing = pywrapcp.RoutingModel(manager)

    def dist_callback(from_idx, to_idx):
        return distance_matrix[manager.IndexToNode(from_idx)][manager.IndexToNode(to_idx)]

    transit_idx = routing.RegisterTransitCallback(dist_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_idx)

    def demand_callback(from_idx):
        return demands[manager.IndexToNode(from_idx)]

    cap_idx = routing.RegisterUnaryTransitCallback(demand_callback)
    routing.AddDimensionWithVehicleCapacity(cap_idx, 0, [vehicle_capacity], True, "Capacity")

    params = pywrapcp.DefaultRoutingSearchParameters()
    params.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC

    solution = routing.SolveWithParameters(params)
    if solution:
        index = routing.Start(0)
        plan = []
        while not routing.IsEnd(index):
            plan.append(manager.IndexToNode(index))
            index = solution.Value(routing.NextVar(index))
        print(f"SUCCESS: OR-Tools solved optimal collection route sequence: {plan}")
        return True
    else:
        print("Failed to find solution.")
        return False

if __name__ == "__main__":
    test_vrp()
