import type {CountryMode, PaymentMethodId, StorePackage} from '../types';

export function formatMoney(amount: number, country: CountryMode): string {
  const num = Number(amount) || 0;
  if (country === 'Bangladesh') {
    return `৳${num.toLocaleString('en-US', {maximumFractionDigits: 0})}`;
  }
  return `₹${num.toLocaleString('en-US', {maximumFractionDigits: 0})}`;
}

export function formatShortMoney(amount: number, country: CountryMode): string {
  const num = Number(amount) || 0;
  if (country === 'Bangladesh') {
    return `৳${num.toLocaleString('en-US', {maximumFractionDigits: 0})}`;
  }
  return `₹${num.toLocaleString('en-US', {maximumFractionDigits: 0})}`;
}

export function getPackagePrice(pkg: StorePackage, country: CountryMode): number {
  return country === 'Bangladesh' ? Number(pkg.priceBdt || 0) : Number(pkg.priceInr || 0);
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export interface PaymentBrand {
  id: PaymentMethodId;
  name: string;
  subtitle: string;
  primary: string;
  secondary: string;
  surface: string;
  border: string;
  textOnPrimary: string;
}

export const PAYMENT_BRANDS: Record<PaymentMethodId, PaymentBrand> = {
  bkash: {
    id: 'bkash',
    name: 'bKash',
    subtitle: 'Send Money (৳)',
    primary: '#E2136E',
    secondary: '#FF4F9A',
    surface: 'rgba(226, 19, 110, 0.14)',
    border: 'rgba(226, 19, 110, 0.42)',
    textOnPrimary: '#FFFFFF',
  },
  nagad: {
    id: 'nagad',
    name: 'Nagad',
    subtitle: 'Send Money (৳)',
    primary: '#ED1C24',
    secondary: '#F7941D',
    surface: 'rgba(237, 28, 36, 0.14)',
    border: 'rgba(247, 148, 29, 0.42)',
    textOnPrimary: '#FFFFFF',
  },
  rocket: {
    id: 'rocket',
    name: 'Rocket',
    subtitle: 'DBBL Mobile Banking (৳)',
    primary: '#8C3494',
    secondary: '#C056CC',
    surface: 'rgba(140, 52, 148, 0.16)',
    border: 'rgba(192, 86, 204, 0.42)',
    textOnPrimary: '#FFFFFF',
  },
  paypal: {
    id: 'paypal',
    name: 'PayPal',
    subtitle: 'PayPal Email Transfer (₹)',
    primary: '#0070BA',
    secondary: '#003087',
    surface: 'rgba(0, 112, 186, 0.16)',
    border: 'rgba(0, 112, 186, 0.45)',
    textOnPrimary: '#FFFFFF',
  },
  upi: {
    id: 'upi',
    name: 'UPI',
    subtitle: 'GPay / PhonePe / Paytm (₹)',
    primary: '#097939',
    secondary: '#F37021',
    surface: 'rgba(9, 121, 57, 0.16)',
    border: 'rgba(9, 121, 57, 0.45)',
    textOnPrimary: '#FFFFFF',
  },
};
