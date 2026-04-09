import { defineConfig } from '@prisma/config';

export default defineConfig({
  datasource: {
    url: process.env.DATABASE_URL, // Nó sẽ đọc từ file .env của bạn
  },
});
