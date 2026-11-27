/**
 * Idempotent schema migrations for all 7 core entities:
 * users, orders, tickets, messages, refunds, escalations, audit_events.
 */
export async function runMigrations(db) {
  if (!(await db.schema.hasTable('users'))) {
    await db.schema.createTable('users', (t) => {
      t.increments('id').primary();
      t.string('name', 120).notNullable();
      t.string('email', 180).notNullable().unique();
      t.string('password_hash', 255).notNullable();
      t.string('role', 30).notNullable().defaultTo('customer'); // 'customer' | 'support_agent'
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
  }

  if (!(await db.schema.hasTable('orders'))) {
    await db.schema.createTable('orders', (t) => {
      t.string('id', 40).primary();
      t.integer('customer_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
      t.string('status', 30).notNullable(); // 'delivered' | 'shipped' | 'cancelled'
      t.timestamp('delivery_date').nullable();
      t.decimal('total_amount', 12, 2).notNullable();
      t.string('item_name', 200).notNullable();
      t.string('category', 80).notNullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.index(['customer_id'], 'idx_orders_customer_id');
    });
  }

  if (!(await db.schema.hasTable('tickets'))) {
    await db.schema.createTable('tickets', (t) => {
      t.increments('id').primary();
      t.integer('customer_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
      t.string('order_id', 40).nullable().references('id').inTable('orders').onDelete('SET NULL');
      t.string('subject', 200).notNullable();
      t.text('description').notNullable();
      t.string('category', 80).notNullable();
      t.string('status', 30).notNullable().defaultTo('open'); // 'open' | 'in_progress' | 'escalated' | 'resolved' | 'closed'
      t.string('priority', 20).notNullable().defaultTo('medium'); // 'low' | 'medium' | 'high'
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('updated_at').defaultTo(db.fn.now());
      t.index(['customer_id'], 'idx_tickets_customer_id');
      t.index(['status', 'priority'], 'idx_tickets_status_priority');
    });
  }

  if (!(await db.schema.hasTable('messages'))) {
    await db.schema.createTable('messages', (t) => {
      t.increments('id').primary();
      t.integer('ticket_id').unsigned().notNullable().references('id').inTable('tickets').onDelete('CASCADE');
      t.string('sender_type', 20).notNullable(); // 'customer' | 'agent' | 'staff' | 'system'
      t.text('content').notNullable();
      t.text('metadata_json').nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.index(['ticket_id'], 'idx_messages_ticket_id');
    });
  }

  if (!(await db.schema.hasTable('refunds'))) {
    await db.schema.createTable('refunds', (t) => {
      t.increments('id').primary();
      t.string('order_id', 40).notNullable().references('id').inTable('orders').onDelete('CASCADE');
      t.integer('ticket_id').unsigned().nullable().references('id').inTable('tickets').onDelete('SET NULL');
      t.decimal('amount', 12, 2).notNullable();
      t.text('reason').notNullable();
      t.string('status', 30).notNullable(); // 'approved' | 'pending_escalation' | 'rejected'
      t.string('idempotency_key', 120).notNullable().unique();
      t.integer('requested_by').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
      t.integer('reviewed_by').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL');
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.index(['order_id'], 'idx_refunds_order_id');
      t.index(['ticket_id'], 'idx_refunds_ticket_id');
    });
  }

  if (!(await db.schema.hasTable('escalations'))) {
    await db.schema.createTable('escalations', (t) => {
      t.increments('id').primary();
      t.integer('ticket_id').unsigned().notNullable().references('id').inTable('tickets').onDelete('CASCADE');
      t.integer('refund_id').unsigned().nullable().references('id').inTable('refunds').onDelete('SET NULL');
      t.text('summary').notNullable();
      t.string('priority', 20).notNullable().defaultTo('high');
      t.integer('assigned_to').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL');
      t.string('decision', 30).notNullable().defaultTo('pending'); // 'pending' | 'approved' | 'rejected' | 'more_info_requested'
      t.text('internal_note').nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('updated_at').defaultTo(db.fn.now());
      t.index(['ticket_id'], 'idx_escalations_ticket_id');
      t.index(['decision'], 'idx_escalations_decision');
    });
  }

  if (!(await db.schema.hasTable('audit_events'))) {
    await db.schema.createTable('audit_events', (t) => {
      t.increments('id').primary();
      t.integer('actor_id').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL');
      t.string('action', 80).notNullable();
      t.string('entity_type', 40).notNullable();
      t.string('entity_id', 60).notNullable();
      t.text('metadata_json').nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.index(['entity_type', 'entity_id'], 'idx_audit_entity');
    });
  }
}
