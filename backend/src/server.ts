import app from './app.js';
import dotenv from 'dotenv';
import { connectDatabase } from './config/database.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDatabase();
  app.listen(PORT, () => {
    console.log(`[Server] Wedding Filmography Backend running on port ${PORT}`);
  });
}

startServer();
