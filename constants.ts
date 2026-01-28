
import { Item, Supplier, User, UserRole } from './types';

export const INITIAL_UOMS = ['PCS', 'KG', 'MTR', 'BOX', 'LTR'];

export const INITIAL_SUPPLIERS: Supplier[] = [
  { id: 'sup1', name: 'Global Tech Solutions', contact: 'contact@globaltech.com' },
  { id: 'sup2', name: 'Elite Hardware Corp', contact: 'sales@elite.com' }
];

export const INITIAL_ITEMS: Item[] = [
  { id: 'item1', name: 'Dell Monitor 24"', uom: 'PCS', openingStock: 50 },
  { id: 'item2', name: 'Logitech Wireless Mouse', uom: 'PCS', openingStock: 100 },
  { id: 'item3', name: 'Cat6 Ethernet Cable', uom: 'MTR', openingStock: 500 }
];

export const INITIAL_USERS: User[] = [
  { 
    id: 'u1', 
    userId: 'admin', 
    name: 'System Admin', 
    password: '123456', 
    role: UserRole.ADMIN, 
    privileges: ['all'] 
  },
  { 
    id: 'u2', 
    userId: 'jdoe', 
    name: 'John Doe', 
    password: 'password123', 
    role: UserRole.MANAGER, 
    privileges: ['read', 'write'] 
  }
];
