import { Coupon } from '../types';

export const INITIAL_COUPONS: Coupon[] = [
  {
    code: 'WELCOME20',
    discountPercentage: 20,
    minOrderValue: 20,
    active: true,
    description: '20% off orders of $20.00 or more',
  },
  {
    code: 'SUMMER50',
    discountPercentage: 50,
    minOrderValue: 40,
    active: true,
    description: '50% off orders of $40.00 or more',
  },
  {
    code: 'GRID10',
    discountPercentage: 10,
    minOrderValue: 0,
    active: true,
    description: '10% off any order, no minimum',
  },
  {
    code: 'LEVELUP15',
    discountPercentage: 15,
    minOrderValue: 25,
    active: true,
    description: '15% off orders of $25.00 or more',
  },
];

