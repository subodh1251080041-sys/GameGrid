import { Order } from '../types';

export const INITIAL_ORDERS: Order[] = [
  {
    orderId: 'ORD-9001',
    customerId: 'U002',
    customerUsername: 'gamer_john',
    gameIds: ['G101', 'G106'],
    gameTitles: ['The Witcher 3: Wild Hunt', 'Hollow Knight'],
    subtotal: 27.49,
    discountAmount: 0,
    finalTotal: 27.49,
    paymentMethod: 'Game Grid Digital Wallet',
    timestamp: '2026-10-25 14:32:10',
  },
  {
    orderId: 'ORD-9002',
    customerId: 'U003',
    customerUsername: 'cyber_sam',
    gameIds: ['G103'],
    gameTitles: ['Elden Ring'],
    subtotal: 50.99,
    discountAmount: 10.0,
    couponCode: 'WELCOME20',
    finalTotal: 40.99,
    paymentMethod: 'Credit/Debit Card (•••• 4242)',
    timestamp: '2026-10-28 18:20:05',
  },
  {
    orderId: 'ORD-9003',
    customerId: 'U002',
    customerUsername: 'gamer_john',
    gameIds: ['G105'],
    gameTitles: ["Baldur's Gate 3"],
    subtotal: 76.49,
    discountAmount: 15.3,
    couponCode: 'WELCOME20',
    finalTotal: 61.19,
    paymentMethod: 'UPI Transfer (john@okaxis)',
    timestamp: '2026-11-12 20:14:44',
  },
];

