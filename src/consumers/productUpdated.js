import { Kafka } from 'kafkajs';

/**
 * Apply one product.updated event: remember the product's name and status, and
 * hide or show its reviews when it is withdrawn or comes back.
 */
export async function applyProductUpdated(store, event) {
  const previous = await store.product(event.sku);
  await store.saveProduct({
    sku: event.sku,
    name: event.name,
    active: event.active,
    priceCents: event.priceCents,
    updatedAt: new Date(event.updatedAt),
  });
  const wasActive = previous ? previous.active : true;
  if (wasActive !== event.active) {
    return store.setHidden(event.sku, !event.active);
  }
  return 0;
}

/** Consume product.updated from catalog-service. */
export async function startProductUpdatedConsumer(store, { brokers, log = console }) {
  const kafka = new Kafka({ clientId: 'review-service', brokers });
  const consumer = kafka.consumer({ groupId: 'review-service' });
  await consumer.connect();
  await consumer.subscribe({ topic: 'product.updated', fromBeginning: false });
  await consumer.run({
    eachMessage: async ({ message }) => {
      let event;
      try {
        event = JSON.parse(message.value.toString());
      } catch {
        log.error('unreadable product.updated message skipped');
        return;
      }
      const changed = await applyProductUpdated(store, event);
      if (changed) log.info(`${event.sku}: ${changed} review(s) ${event.active ? 'shown' : 'hidden'}`);
    },
  });
  return consumer;
}
