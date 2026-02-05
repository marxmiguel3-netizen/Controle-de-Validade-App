
export type ExpirationStatus = 'OK' | 'ATENÇÃO' | 'URGENTE' | 'VENCIDO';

export interface Product {
  id: string;
  name: string;
  userEmail: string; // Vínculo com o promotor
  createdAt: number;
}

export interface ExpirationRecord {
  id: string;
  productId: string;
  expiryDate: string; // ISO format
  userEmail: string; // Vínculo com o promotor
  createdAt: number;
}

export interface User {
  email: string;
  password?: string; // Necessário para o login local
  name: string;
  store: string;
  photoUrl: string;
}
