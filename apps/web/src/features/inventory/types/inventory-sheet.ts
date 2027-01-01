import { type Ingredient, type Lot, type Purchase, type Supplier } from '#shared/model';

export type Sheet =
  | { kind: 'xml' }
  | { kind: 'ingredient'; item?: Ingredient }
  | { kind: 'adjust'; item: Ingredient; lot?: Lot }
  | { kind: 'supplier'; supplier?: Supplier }
  | { kind: 'purchase'; purchase?: Purchase; suggest?: Ingredient[] }
  | { kind: 'receipt'; purchase: Purchase }
  | { kind: 'detail'; item: Ingredient };
