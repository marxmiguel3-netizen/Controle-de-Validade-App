
import { differenceInDays, parseISO, startOfDay } from 'date-fns';
import { ExpirationStatus } from './types';

export const calculateStatus = (expiryDateStr: string): ExpirationStatus => {
  const today = startOfDay(new Date());
  const expiryDate = startOfDay(parseISO(expiryDateStr));
  const daysDiff = differenceInDays(expiryDate, today);

  if (daysDiff < 0) return 'VENCIDO';
  if (daysDiff <= 14) return 'URGENTE'; // Abrange de 0 a 14 dias
  if (daysDiff <= 29) return 'ATENÇÃO'; // Abrange de 15 a 29 dias
  return 'OK'; // 30 dias ou mais
};

export const formatDaysLeft = (expiryDateStr: string): string => {
  const today = startOfDay(new Date());
  const expiryDate = startOfDay(parseISO(expiryDateStr));
  const daysDiff = differenceInDays(expiryDate, today);

  if (daysDiff === 0) return 'Vence hoje!';
  if (daysDiff < 0) return `Vencido há ${Math.abs(daysDiff)} dias`;
  return `${daysDiff} dias restantes`;
};

export const generateId = () => Math.random().toString(36).substr(2, 9);
