export interface FineliFood {
  id?: unknown; name?: { fi?: unknown; en?: unknown; sv?: unknown };
  unit?: unknown; amount?: unknown; mass?: unknown; sugar?: unknown; energy?: unknown;
  // Positional data[] and undocumented energyKcal are deliberately not used.
}
export interface FineliComponent {
  code?: unknown; unitOfMeasurement?: { code?: unknown };
}
