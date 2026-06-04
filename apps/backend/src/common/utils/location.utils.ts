/**
 * Calculate distance between two coordinates using Haversine formula
 * @param lat1 Latitude of first point
 * @param lng1 Longitude of first point
 * @param lat2 Latitude of second point
 * @param lng2 Longitude of second point
 * @returns Distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 100) / 100; // Round to 2 decimal places
}

/**
 * Estimate trip duration based on distance
 * Assumes average speed of 30 km/h in city traffic
 * @param distance Distance in kilometers
 * @returns Duration in minutes
 */
export function estimateDuration(distance: number): number {
  const averageSpeedKmh = 30;
  const durationHours = distance / averageSpeedKmh;
  const durationMinutes = Math.ceil(durationHours * 60);
  return durationMinutes;
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
