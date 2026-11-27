import bcrypt from 'bcryptjs';

function daysAgoIso(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

/**
 * Seeds deterministic demo users, orders, and a sample support ticket.
 * Idempotent: skips if users already exist.
 */
export async function runSeeds(db) {
  const existing = await db('users').count('id as count').first();
  if (Number(existing?.count || 0) > 0) {
    return;
  }

  const customerHash = await bcrypt.hash('DemoPass123!', 10);
  const agentHash = await bcrypt.hash('AgentPass123!', 10);

  await db('users').insert([
    {
      name: 'Aarav Sharma',
      email: 'customer@demo.com',
      password_hash: customerHash,
      role: 'customer',
    },
    {
      name: 'Priya Nair',
      email: 'other@demo.com',
      password_hash: customerHash,
      role: 'customer',
    },
    {
      name: 'Rohan Mehta (Support)',
      email: 'agent@demo.com',
      password_hash: agentHash,
      role: 'support_agent',
    },
  ]);

  const customer = await db('users').where({ email: 'customer@demo.com' }).first();
  const otherCustomer = await db('users').where({ email: 'other@demo.com' }).first();

  await db('orders').insert([
    {
      id: 'ORD-1001',
      customer_id: customer.id,
      status: 'delivered',
      delivery_date: daysAgoIso(2),
      total_amount: 2499.0,
      item_name: 'Noise-Canceling Wireless Earbuds',
      category: 'Electronics',
    },
    {
      id: 'ORD-1002',
      customer_id: customer.id,
      status: 'delivered',
      delivery_date: daysAgoIso(3),
      total_amount: 12500.0,
      item_name: '27-inch 4K IPS Monitor',
      category: 'Electronics',
    },
    {
      id: 'ORD-1003',
      customer_id: customer.id,
      status: 'delivered',
      delivery_date: daysAgoIso(25),
      total_amount: 1800.0,
      item_name: 'Cotton Denim Jacket',
      category: 'Apparel',
    },
    {
      id: 'ORD-1004',
      customer_id: customer.id,
      status: 'delivered',
      delivery_date: daysAgoIso(1),
      total_amount: 650.0,
      item_name: 'Organic Cold-Pressed Olive Oil (1L)',
      category: 'Groceries',
    },
    {
      id: 'ORD-1005',
      customer_id: customer.id,
      status: 'shipped',
      delivery_date: null,
      total_amount: 1499.0,
      item_name: 'Ceramic Pour-Over Coffee Kettle',
      category: 'Home',
    },
    {
      id: 'ORD-2001',
      customer_id: otherCustomer.id,
      status: 'delivered',
      delivery_date: daysAgoIso(2),
      total_amount: 3200.0,
      item_name: 'Mechanical Keyboard',
      category: 'Electronics',
    },
  ]);

  const inserted = await db('tickets')
    .insert({
      customer_id: customer.id,
      order_id: 'ORD-1005',
      subject: 'Delivery ETA for coffee kettle',
      description: 'My order ORD-1005 has been in shipped status for 2 days. When will it arrive?',
      category: 'Order Tracking',
      status: 'open',
      priority: 'low',
    })
    .returning('id');
  const ticketId = typeof inserted[0] === 'object' ? inserted[0].id : inserted[0];

  await db('messages').insert([
    {
      ticket_id: ticketId,
      sender_type: 'customer',
      content: 'My order ORD-1005 has been in shipped status for 2 days. When will it arrive?',
    },
    {
      ticket_id: ticketId,
      sender_type: 'agent',
      content:
        'Your order ORD-1005 (Ceramic Pour-Over Coffee Kettle) is currently in transit (status: shipped). Standard delivery completes within 3–5 business days.',
    },
  ]);
}
