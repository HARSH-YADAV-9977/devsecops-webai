import { Router } from 'express';

const POLICY_CARDS = [
  {
    category: 'Electronics',
    windowLabel: '7 Days Window',
    windowDays: 7,
    summary: 'Full refund or replacement within 7 days of delivery. Refunds above ₹5,000 require human support review.',
    eligibleReasons: ['Defective or dead on arrival', 'Damaged in transit', 'Wrong item delivered', 'Missing accessories'],
    exceptions: ['Physical damage from misuse', 'Missing original box or serial tag'],
    condition: 'Must include original accessories, cables, and packaging.',
  },
  {
    category: 'Apparel',
    windowLabel: '14 Days Window',
    windowDays: 14,
    summary: 'Easy 14-day return window from the delivery date for size, fit, or quality issues.',
    eligibleReasons: ['Size or fit issue', 'Damaged or torn fabric', 'Wrong color or item received'],
    exceptions: ['Worn, washed, or altered garments', 'Missing brand tags'],
    condition: 'Tags must be intact and garment unworn.',
  },
  {
    category: 'Home',
    windowLabel: '10 Days Window',
    windowDays: 10,
    summary: '10-day return coverage for kitchenware, decor, and home essentials.',
    eligibleReasons: ['Damaged on arrival', 'Defective item', 'Wrong item delivered'],
    exceptions: ['Used kitchenware or broken by customer', 'Orders still in shipped status'],
    condition: 'Unused and in original packaging. Order must be delivered first.',
  },
  {
    category: 'Groceries',
    windowLabel: 'Non-Returnable',
    windowDays: 0,
    summary: 'Perishable groceries are non-returnable once delivered for food safety.',
    eligibleReasons: ['Spoiled on arrival (requires staff escalation)', 'Wrong item delivered (requires staff escalation)'],
    exceptions: ['Opened or partially consumed items', 'Change of mind after delivery'],
    condition: 'Standard auto-refund is disabled; damaged/spoiled cases require manual support review.',
  },
];

export function createPolicyRouter() {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      autoRefundLimitInr: 5000,
      policies: POLICY_CARDS,
    });
  });

  return router;
}
