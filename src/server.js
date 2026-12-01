import mongoose from 'mongoose';
import { createApp } from './app.js';
import { startProductUpdatedConsumer } from './consumers/productUpdated.js';
import { mongoStore } from './lib/store.js';

const port = Number(process.env.PORT ?? 3000);
const mongoUrl = process.env.MONGO_URL ?? 'mongodb://mongo:27017/reviews';
const brokers = (process.env.KAFKA_BROKERS ?? 'kafka:9092').split(',');

await mongoose.connect(mongoUrl);
const consumer = await startProductUpdatedConsumer(mongoStore, { brokers });
const server = createApp(mongoStore).listen(port, () => console.log(`review-service on :${port}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    server.close();
    await consumer.disconnect();
    await mongoose.disconnect();
    process.exit(0);
  });
}
