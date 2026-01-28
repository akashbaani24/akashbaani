
export type UoM = string;

export interface Supplier {
  id: string;
  name: string;
  contact: string;
}

export interface Item {
  id: string;
  name: string;
  uom: UoM;
  openingStock: number;
}

export interface Purchase {
  id: string;
  date: string;
  itemId: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
  billNumber: string;
  supplierId: string;
}

export interface Despatch {
  id: string;
  date: string;
  itemId: string;
  qty: number;
  entityName: string;
  grfNo: string;
  reqNo: string;
  orderNo: string;
}

export enum AdjustmentType {
  EXCESS = 'Excess',
  SHORTAGE = 'Shortage',
  WASTAGE = 'Wastage'
}

export interface Adjustment {
  id: string;
  date: string;
  itemId: string;
  qty: number;
  type: AdjustmentType;
  reason: string;
}

export enum UserRole {
  ADMIN = 'Admin',
  MANAGER = 'Manager',
  USER = 'User'
}

export interface User {
  id: string;
  userId: string;
  name: string;
  password?: string;
  role: UserRole;
  privileges: string[];
}

export interface StockSummary {
  itemId: string;
  itemName: string;
  openingStock: number;
  purchaseQty: number;
  despatchQty: number;
  adjustmentQty: number;
  balanceQty: number;
  uom: string;
  totalPurchaseValue: number;
}

export enum ReportType {
  PURCHASE = 'Purchase Report',
  DESPATCH = 'Despatch Report',
  ADJUSTMENT = 'Adjustment Report'
}
