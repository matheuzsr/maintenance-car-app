import type { LocationQueryRaw } from 'vue-router';

export function vehicleSelectionTarget(
  path: string,
  query: LocationQueryRaw,
  routeVehicleId: string | undefined,
  selectedId: string,
): { path: string; query: LocationQueryRaw } {
  if (routeVehicleId) {
    const segments = path.split('/');
    const vehicleIndex = segments.indexOf('vehicles');
    if (vehicleIndex >= 0 && segments[vehicleIndex + 1] === routeVehicleId) {
      segments[vehicleIndex + 1] = selectedId;
      const { vehicle: _vehicle, ...remainingQuery } = query;
      const resourceIndex = vehicleIndex + 3;
      const resource = segments[resourceIndex];
      // Existing plans, records and expenses belong to the original vehicle.
      const target =
        resource && resource !== 'new'
          ? segments.slice(0, resourceIndex)
          : segments;
      return { path: target.join('/'), query: remainingQuery };
    }
  }

  return { path, query: { ...query, vehicle: selectedId } };
}
