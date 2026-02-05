
import { ExpirationStatus } from './types';

export const STATUS_CONFIG: Record<ExpirationStatus, { 
  label: string; 
  color: string; 
  bgColor: string; 
  borderColor: string;
  order: number;
}> = {
  'OK': {
    label: 'OK',
    color: 'text-white',
    bgColor: 'bg-emerald-500',
    borderColor: 'border-emerald-500',
    order: 0
  },
  'ATENÇÃO': {
    label: 'Atenção',
    color: 'text-white',
    bgColor: 'bg-orange-500',
    borderColor: 'border-orange-500',
    order: 1
  },
  'URGENTE': {
    label: 'Urgente',
    color: 'text-white',
    bgColor: 'bg-red-600',
    borderColor: 'border-red-600',
    order: 2
  },
  'VENCIDO': {
    label: 'Vencido',
    color: 'text-white',
    bgColor: 'bg-zinc-900',
    borderColor: 'border-zinc-900',
    order: 3
  }
};

export const STORAGE_KEYS = {
  PRODUCTS: 'cv_products',
  EXPIRATIONS: 'cv_expirations',
  USER: 'cv_user'
};
